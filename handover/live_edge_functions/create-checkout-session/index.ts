import { withSupabase } from 'npm:@supabase/server@^1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

const authenticatedHandler = withSupabase(
  { auth: 'user' },
  async (req, { supabase }) => {
    if (req.method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, 405);
    if (Number(req.headers.get('content-length') ?? '0') > 2_048) {
      return jsonResponse({ error: 'request_too_large' }, 413);
    }

    let body: { plan?: string; idempotency_key?: string };
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'invalid_json' }, 400);
    }

    if (body.plan !== 'monthly' && body.plan !== 'annual') {
      return jsonResponse({ error: 'plan_must_be_monthly_or_annual' }, 400);
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const appBaseUrl = Deno.env.get('APP_BASE_URL');
    const priceId = body.plan === 'monthly'
      ? Deno.env.get('STRIPE_PRICE_MONTHLY')
      : Deno.env.get('STRIPE_PRICE_ANNUAL');
    if (!stripeKey || !appBaseUrl || !priceId) {
      return jsonResponse({ error: 'billing_not_configured' }, 503);
    }

    let appUrl: URL;
    try {
      appUrl = new URL(appBaseUrl);
    } catch {
      return jsonResponse({ error: 'invalid_app_base_url' }, 503);
    }
    if (appUrl.protocol !== 'https:' && appUrl.hostname !== 'localhost') {
      return jsonResponse({ error: 'app_base_url_must_use_https' }, 503);
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: 'unauthorized' }, 401);
    const user = authData.user;

    const { data: subscriptionHistory, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('status,current_period_end,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (subscriptionError) return jsonResponse({ error: 'subscription_lookup_failed' }, 503);
    const previousSubscription = subscriptionHistory?.[0] ?? null;
    const activeSubscriptionRows = (subscriptionHistory ?? [])
      .filter((subscription) => ['active', 'trialing'].includes(subscription.status));
    for (const subscription of activeSubscriptionRows) {
      const periodEnd = typeof subscription.current_period_end === 'string'
        ? Date.parse(subscription.current_period_end)
        : Number.NaN;
      if (!Number.isFinite(periodEnd)) {
        return jsonResponse({ error: 'subscription_period_verification_failed' }, 503);
      }
      if (periodEnd > Date.now()) {
        return jsonResponse({ error: 'subscription_already_active' }, 409);
      }
    }

    const successUrl = new URL('/', appUrl);
    successUrl.hash = 'account';
    successUrl.searchParams.set('billing', 'success');
    successUrl.searchParams.set('session_id', '{CHECKOUT_SESSION_ID}');
    const cancelUrl = new URL('/', appUrl);
    cancelUrl.hash = 'account';
    cancelUrl.searchParams.set('checkout', 'canceled');

    const form = new URLSearchParams();
    form.set('mode', 'subscription');
    form.set('line_items[0][price]', priceId);
    form.set('line_items[0][quantity]', '1');
    form.set('success_url', successUrl.toString());
    form.set('cancel_url', cancelUrl.toString());
    form.set('client_reference_id', user.id);
    form.set('metadata[user_id]', user.id);
    form.set('metadata[plan]', body.plan);
    form.set('subscription_data[metadata][user_id]', user.id);
    form.set('subscription_data[metadata][plan]', body.plan);
    // The agreed 30-day introductory trial applies to the lowest paid tier (monthly).
    if (body.plan === 'monthly' && !previousSubscription) {
      form.set('subscription_data[trial_period_days]', '30');
    }
    if (user.email) form.set('customer_email', user.email);

    const requestId = body.idempotency_key && /^[0-9a-f-]{36}$/i.test(body.idempotency_key)
      ? body.idempotency_key
      : crypto.randomUUID();

    let stripeResponse: Response;
    try {
      stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': `${user.id}:${body.plan}:${requestId}`,
        },
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return jsonResponse({ error: 'payment_provider_unavailable' }, 502);
    }

    const stripeResult = await stripeResponse.json();
    if (!stripeResponse.ok || typeof stripeResult?.url !== 'string') {
      console.error('Stripe checkout creation failed with status', stripeResponse.status);
      return jsonResponse({ error: 'checkout_session_creation_failed' }, 502);
    }

    return jsonResponse({ checkout_url: stripeResult.url, session_id: stripeResult.id });
  },
);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const response = await authenticatedHandler(req);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    console.error('create-checkout-session request failed', error instanceof Error ? error.message : 'unknown_error');
    return jsonResponse({ error: 'request_failed' }, 500);
  }
});