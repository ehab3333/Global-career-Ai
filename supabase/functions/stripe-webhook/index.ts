import { withSupabase } from 'npm:@supabase/server@^1';
import Stripe from 'npm:stripe@17.7.0';
import postgres from 'npm:postgres@3.4.7';

const databaseUrl = Deno.env.get('SUPABASE_DB_URL');
if (!databaseUrl) throw new Error('SUPABASE_DB_URL is required');
const sql = postgres(databaseUrl, { max: 1, prepare: false, connect_timeout: 10, idle_timeout: 5 });

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'stripe-signature, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function unixTimestamp(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return new Date(value * 1000).toISOString();
}

function stripeObjectId(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id;
    return typeof id === 'string' ? id : null;
  }
  return null;
}

const webhookHandler = withSupabase(
  { auth: 'none' },
  async (req) => {
    if (req.method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, 405);
    if (Number(req.headers.get('content-length') ?? '0') > 1_048_576) {
      return jsonResponse({ error: 'payload_too_large' }, 413);
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET');
    const monthlyPriceId = Deno.env.get('STRIPE_PRICE_MONTHLY');
    const annualPriceId = Deno.env.get('STRIPE_PRICE_ANNUAL');
    if (!stripeKey || !signingSecret || !monthlyPriceId || !annualPriceId) {
      return jsonResponse({ error: 'billing_not_configured' }, 503);
    }

    const signature = req.headers.get('stripe-signature');
    if (!signature) return jsonResponse({ error: 'missing_signature' }, 400);
    const rawBody = await req.text();

    let event: Stripe.Event;
    try {
      const stripe = new Stripe(stripeKey, { apiVersion: '2025-02-24.acacia' });
      event = await stripe.webhooks.constructEventAsync(
        rawBody,
        signature,
        signingSecret,
        undefined,
        Stripe.createSubtleCryptoProvider(),
      );
    } catch {
      return jsonResponse({ error: 'invalid_signature' }, 400);
    }

    try {
      const result = await sql.begin(async (tx) => {
        const inserted = await tx`
          INSERT INTO private.stripe_webhook_events (event_id, event_type, event_created, outcome)
          VALUES (${event.id}, ${event.type}, ${event.created}, 'processing')
          ON CONFLICT (event_id) DO NOTHING
          RETURNING event_id
        `;
        if (inserted.length === 0) return { duplicate: true };

        const supported = new Set([
          'customer.subscription.created',
          'customer.subscription.updated',
          'customer.subscription.deleted',
        ]);
        if (!supported.has(event.type)) {
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'ignored'
            WHERE event_id = ${event.id}
          `;
          return { ignored: true };
        }

        const subscription = event.data.object as unknown as Record<string, any>;
        const subscriptionId = typeof subscription.id === 'string' ? subscription.id : null;
        const customerId = stripeObjectId(subscription.customer);
        const subscriptionStatus = typeof subscription.status === 'string' ? subscription.status : null;
        const priceId = subscription.items?.data?.[0]?.price?.id;
        const plan = priceId === monthlyPriceId ? 'monthly' : priceId === annualPriceId ? 'annual' : null;

        if (!subscriptionId || !subscriptionStatus || typeof priceId !== 'string') {
          throw new Error('Incomplete subscription event');
        }
        if (!plan) {
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'unmapped_price'
            WHERE event_id = ${event.id}
          `;
          return { unmapped_price: true };
        }

        const currentPeriodStart = unixTimestamp(subscription.current_period_start);
        const currentPeriodEnd = unixTimestamp(subscription.current_period_end);
        if ((subscriptionStatus === 'active' || subscriptionStatus === 'trialing') && !currentPeriodEnd) {
          throw new Error('Active subscription missing current_period_end');
        }

        let userId = typeof subscription.metadata?.user_id === 'string'
          ? subscription.metadata.user_id
          : null;
        if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
          const mapped = await tx`
            SELECT user_id
            FROM private.stripe_billing
            WHERE stripe_subscription_id = ${subscriptionId}
               OR (${customerId}::text IS NOT NULL AND stripe_customer_id = ${customerId})
            LIMIT 1
            FOR UPDATE
          `;
          userId = mapped.length ? mapped[0].user_id : null;
        }
        if (!userId) {
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'unmapped_user'
            WHERE event_id = ${event.id}
          `;
          return { unmapped_user: true };
        }

        const previous = await tx`
          SELECT last_event_created
          FROM private.stripe_billing
          WHERE user_id = ${userId}
          FOR UPDATE
        `;
        if (previous.length && Number(previous[0].last_event_created) > event.created) {
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'ignored_out_of_order'
            WHERE event_id = ${event.id}
          `;
          return { ignored_out_of_order: true };
        }

        const cancelAtPeriodEnd = subscription.cancel_at_period_end === true;
        await tx`
          INSERT INTO private.stripe_billing (
            user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id,
            plan, status, current_period_start, current_period_end,
            cancel_at_period_end, last_event_created, updated_at
          ) VALUES (
            ${userId}, ${customerId}, ${subscriptionId}, ${priceId},
            ${plan}, ${subscriptionStatus}, ${currentPeriodStart}, ${currentPeriodEnd},
            ${cancelAtPeriodEnd}, ${event.created}, now()
          )
          ON CONFLICT (user_id) DO UPDATE SET
            stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, private.stripe_billing.stripe_customer_id),
            stripe_subscription_id = EXCLUDED.stripe_subscription_id,
            stripe_price_id = EXCLUDED.stripe_price_id,
            plan = EXCLUDED.plan,
            status = EXCLUDED.status,
            current_period_start = EXCLUDED.current_period_start,
            current_period_end = EXCLUDED.current_period_end,
            cancel_at_period_end = EXCLUDED.cancel_at_period_end,
            last_event_created = EXCLUDED.last_event_created,
            updated_at = now()
          WHERE EXCLUDED.last_event_created >= private.stripe_billing.last_event_created
        `;

        await tx`
          INSERT INTO public.subscriptions (user_id, status, plan, current_period_end, updated_at)
          VALUES (${userId}, ${subscriptionStatus}, ${plan}, ${currentPeriodEnd}, now())
          ON CONFLICT (user_id) DO UPDATE SET
            status = EXCLUDED.status,
            plan = EXCLUDED.plan,
            current_period_end = EXCLUDED.current_period_end,
            updated_at = now()
        `;

        await tx`
          UPDATE private.stripe_webhook_events
          SET outcome = 'processed'
          WHERE event_id = ${event.id}
        `;
        return { processed: true };
      });

      return jsonResponse({ received: true, ...result });
    } catch (error) {
      console.error('Stripe webhook processing failed', error instanceof Error ? error.message : 'unknown_error');
      return jsonResponse({ error: 'webhook_processing_failed' }, 500);
    }
  },
);

Deno.serve(webhookHandler);