import { withSupabase } from 'npm:@supabase/server@^1';
import Stripe from 'npm:stripe@17.7.0';
import postgres from 'npm:postgres@3.4.7';

const databaseUrl = Deno.env.get('SUPABASE_DB_URL');
if (!databaseUrl) throw new Error('SUPABASE_DB_URL is required');
const sql = postgres(databaseUrl, { max: 1, prepare: false, connect_timeout: 10, idle_timeout: 5 });

const MAX_WEBHOOK_BYTES = 1_048_576;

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

    const declaredLength = Number(req.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_WEBHOOK_BYTES) {
      return jsonResponse({ error: 'payload_too_large' }, 413);
    }

    const rawBytes = new Uint8Array(await req.arrayBuffer());
    if (rawBytes.byteLength > MAX_WEBHOOK_BYTES) {
      return jsonResponse({ error: 'payload_too_large' }, 413);
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET');
    const monthlyPriceId = Deno.env.get('STRIPE_PRICE_MONTHLY');
    const annualPriceId = Deno.env.get('STRIPE_PRICE_ANNUAL');
    const employerMonthlyPriceId = Deno.env.get('STRIPE_EMPLOYER_PRICE_MONTHLY');
    const employerAnnualPriceId = Deno.env.get('STRIPE_EMPLOYER_PRICE_ANNUAL');
    if (!stripeKey || !signingSecret) {
      return jsonResponse({ error: 'billing_not_configured' }, 503);
    }

    const signature = req.headers.get('stripe-signature');
    if (!signature) return jsonResponse({ error: 'missing_signature' }, 400);
    const rawBody = new TextDecoder().decode(rawBytes);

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
          'checkout.session.completed',
          'checkout.session.expired',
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

        if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.expired') {
          const session = event.data.object as unknown as Record<string, any>;
          const organizationId = typeof session.metadata?.organization_id === 'string'
            ? session.metadata.organization_id
            : null;
          const trialClaimId = typeof session.metadata?.trial_claim_id === 'string'
            ? session.metadata.trial_claim_id
            : null;
          if (trialClaimId) {
            if (!organizationId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)
                || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(trialClaimId)) {
              throw new Error('Invalid employer trial claim metadata on checkout session');
            }
            if (event.type === 'checkout.session.completed') {
              const consumed = await tx`
                UPDATE private.employer_trial_claims
                SET claim_status = 'consumed',
                    reserved_until = NULL,
                    stripe_checkout_session_id = ${typeof session.id === 'string' ? session.id : null},
                    consumed_at = COALESCE(consumed_at, now())
                WHERE organization_id = ${organizationId}::uuid
                  AND claim_id = ${trialClaimId}::uuid
                  AND (stripe_checkout_session_id IS NULL OR stripe_checkout_session_id = ${typeof session.id === 'string' ? session.id : null})
                  AND (claim_status = 'reserved' OR claim_status = 'consumed')
                RETURNING organization_id
              `;
              if (consumed.length !== 1) throw new Error('Employer trial claim does not match completed checkout');
            } else {
              const checkoutSessionId = typeof session.id === 'string' ? session.id : null;
              if (!checkoutSessionId) {
                throw new Error('Expired employer checkout session is missing its session ID');
              }
              const released = await tx`
                UPDATE private.employer_trial_claims
                SET claim_status = 'released',
                    reserved_until = NULL,
                    stripe_checkout_session_id = COALESCE(stripe_checkout_session_id, ${checkoutSessionId})
                WHERE organization_id = ${organizationId}::uuid
                  AND claim_id = ${trialClaimId}::uuid
                  AND (stripe_checkout_session_id IS NULL OR stripe_checkout_session_id = ${checkoutSessionId})
                  AND claim_status = 'reserved'
                RETURNING organization_id
              `;
              if (released.length !== 1) {
                const existing = await tx`
                  SELECT claim_status
                  FROM private.employer_trial_claims
                  WHERE organization_id = ${organizationId}::uuid
                    AND claim_id = ${trialClaimId}::uuid
                    AND stripe_checkout_session_id = ${checkoutSessionId}
                  FOR UPDATE
                `;
                if (
                  existing.length !== 1 ||
                  !['consumed', 'released'].includes(existing[0].claim_status)
                ) {
                  throw new Error('Expired employer checkout does not match an active or completed trial claim');
                }
              }
            }
          }
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = ${event.type === 'checkout.session.completed' ? 'employer_checkout_completed' : 'employer_checkout_expired'}
            WHERE event_id = ${event.id}
          `;
          return { employer_checkout_lifecycle: event.type };
        }

        const subscription = event.data.object as unknown as Record<string, any>;
        const subscriptionId = typeof subscription.id === 'string' ? subscription.id : null;
        const customerId = stripeObjectId(subscription.customer);
        const subscriptionStatus = typeof subscription.status === 'string' ? subscription.status : null;
        const priceId = subscription.items?.data?.[0]?.price?.id;
        const plan = priceId === monthlyPriceId ? 'monthly' : priceId === annualPriceId ? 'annual' : null;
        const employerPlan = priceId === employerMonthlyPriceId
          ? { code: 'employer_monthly', interval: 'month' }
          : priceId === employerAnnualPriceId
          ? { code: 'employer_annual', interval: 'year' }
          : null;

        if (!subscriptionId || !subscriptionStatus || typeof priceId !== 'string') {
          throw new Error('Incomplete subscription event');
        }

        const currentPeriodStart = unixTimestamp(subscription.current_period_start);
        const currentPeriodEnd = unixTimestamp(subscription.current_period_end);
        if ((subscriptionStatus === 'active' || subscriptionStatus === 'trialing') && !currentPeriodEnd) {
          throw new Error('Active subscription missing current_period_end');
        }

        const metadataOrganizationId = typeof subscription.metadata?.organization_id === 'string'
          ? subscription.metadata.organization_id
          : null;
        const isOrganizationSubscription = Boolean(metadataOrganizationId || employerPlan);

        if (isOrganizationSubscription) {
          if (!employerMonthlyPriceId || !employerAnnualPriceId) {
            throw new Error('Employer billing price mapping is not configured');
          }
          if (!employerPlan) {
            await tx`
              UPDATE private.stripe_webhook_events
              SET outcome = 'unmapped_employer_price'
              WHERE event_id = ${event.id}
            `;
            return { unmapped_employer_price: true };
          }

          let organizationId = metadataOrganizationId;
          const trialClaimId = typeof subscription.metadata?.trial_claim_id === 'string'
            ? subscription.metadata.trial_claim_id
            : null;
          if (subscription.trial_start) {
            if (employerPlan.interval !== 'month' || !trialClaimId
                || !metadataOrganizationId
                || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(metadataOrganizationId)
                || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(trialClaimId)) {
              throw new Error('Employer trial subscription missing valid monthly trial claim');
            }
            const consumed = await tx`
              UPDATE private.employer_trial_claims
              SET claim_status = 'consumed',
                  reserved_until = NULL,
                  consumed_at = COALESCE(consumed_at, now())
              WHERE organization_id = ${metadataOrganizationId}::uuid
                AND claim_id = ${trialClaimId}::uuid
                AND (claim_status = 'reserved' OR claim_status = 'consumed')
              RETURNING organization_id
            `;
            if (consumed.length !== 1) {
              throw new Error('Employer trial claim does not match signed subscription metadata');
            }
          }
          if (!organizationId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
            const mappedOrganization = await tx`
              SELECT organization_id
              FROM private.employer_subscriptions
              WHERE provider_subscription_id = ${subscriptionId}
                 OR (${customerId}::text IS NOT NULL AND provider_customer_id = ${customerId})
              LIMIT 1
              FOR UPDATE
            `;
            organizationId = mappedOrganization.length ? mappedOrganization[0].organization_id : null;
          }
          if (!organizationId) {
            await tx`
              UPDATE private.stripe_webhook_events
              SET outcome = 'unmapped_organization'
              WHERE event_id = ${event.id}
            `;
            return { unmapped_organization: true };
          }

          const previousEmployerEvent = await tx`
            SELECT last_provider_event_created
            FROM private.employer_subscriptions
            WHERE organization_id = ${organizationId}
            FOR UPDATE
          `;
          if (previousEmployerEvent.length && Number(previousEmployerEvent[0].last_provider_event_created ?? 0) > event.created) {
            await tx`
              INSERT INTO private.employer_billing_events
                (provider, provider_event_id, event_type, organization_id, processing_status, failure_code)
              VALUES ('stripe', ${event.id}, ${event.type}, ${organizationId}, 'ignored', 'out_of_order')
              ON CONFLICT (provider, provider_event_id) DO NOTHING
            `;
            await tx`
              UPDATE private.stripe_webhook_events
              SET outcome = 'ignored_employer_out_of_order'
              WHERE event_id = ${event.id}
            `;
            return { ignored_employer_out_of_order: true };
          }

          await tx`
            INSERT INTO private.employer_billing_events
              (provider, provider_event_id, event_type, organization_id, processing_status, processed_at)
            VALUES ('stripe', ${event.id}, ${event.type}, ${organizationId}, 'processed', now())
            ON CONFLICT (provider, provider_event_id) DO NOTHING
          `;

          await tx`
            INSERT INTO private.employer_subscriptions (
              organization_id, provider, provider_customer_id, provider_subscription_id,
              plan_code, billing_interval, status, trial_start, trial_end,
              current_period_start, current_period_end, cancel_at_period_end,
              canceled_at, last_provider_event_id, last_provider_event_created, updated_at
            ) VALUES (
              ${organizationId}, 'stripe', ${customerId}, ${subscriptionId},
              ${employerPlan.code}, ${employerPlan.interval}, ${subscriptionStatus},
              ${unixTimestamp(subscription.trial_start)}, ${unixTimestamp(subscription.trial_end)},
              ${currentPeriodStart}, ${currentPeriodEnd}, ${subscription.cancel_at_period_end === true},
              ${unixTimestamp(subscription.canceled_at)}, ${event.id}, ${event.created}, now()
            )
            ON CONFLICT (organization_id) DO UPDATE SET
              provider = EXCLUDED.provider,
              provider_customer_id = COALESCE(EXCLUDED.provider_customer_id, private.employer_subscriptions.provider_customer_id),
              provider_subscription_id = EXCLUDED.provider_subscription_id,
              plan_code = EXCLUDED.plan_code,
              billing_interval = EXCLUDED.billing_interval,
              status = EXCLUDED.status,
              trial_start = EXCLUDED.trial_start,
              trial_end = EXCLUDED.trial_end,
              current_period_start = EXCLUDED.current_period_start,
              current_period_end = EXCLUDED.current_period_end,
              cancel_at_period_end = EXCLUDED.cancel_at_period_end,
              canceled_at = EXCLUDED.canceled_at,
              last_provider_event_id = EXCLUDED.last_provider_event_id,
              last_provider_event_created = EXCLUDED.last_provider_event_created,
              updated_at = now()
            WHERE EXCLUDED.last_provider_event_created >= COALESCE(private.employer_subscriptions.last_provider_event_created, 0)
          `;

          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'processed_employer'
            WHERE event_id = ${event.id}
          `;
          return { employer_processed: true };
        }

        if (!plan) {
          await tx`
            UPDATE private.stripe_webhook_events
            SET outcome = 'unmapped_price'
            WHERE event_id = ${event.id}
          `;
          return { unmapped_price: true };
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
        const updatedBilling = await tx`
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
          RETURNING user_id
        `;

        if (updatedBilling.length > 0) {
          await tx`
            INSERT INTO public.subscriptions (user_id, status, plan, current_period_end, updated_at)
            VALUES (${userId}, ${subscriptionStatus}, ${plan}, ${currentPeriodEnd}, now())
            ON CONFLICT (user_id) DO UPDATE SET
              status = EXCLUDED.status,
              plan = EXCLUDED.plan,
              current_period_end = EXCLUDED.current_period_end,
              updated_at = now()
          `;
        }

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