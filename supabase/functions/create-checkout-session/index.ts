import { withSupabase } from 'npm:@supabase/server@^1';

const allowedOrigins = new Set([
  'https://global-career-ai.vercel.app',
]);

const MAX_REQUEST_BYTES = 2_048;

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = allowedOrigins.has(origin) ? origin : 'https://global-career-ai.vercel.app';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
    'Content-Type': 'application/json',
  };
}

function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: buildCorsHeaders(req) });
}

const authenticatedHandler = withSupabase(
  { auth: 'user' },
  async (req, { supabase }) => {
    if (req.method !== 'POST') return jsonResponse(req, { error: 'method_not_allowed' }, 405);

    const origin = req.headers.get('origin');
    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse(req, { error: 'origin_not_allowed' }, 403);
    }

    const headerLength = Number(req.headers.get('content-length') ?? '0');
    if (Number.isFinite(headerLength) && headerLength > MAX_REQUEST_BYTES) {
      return jsonResponse(req, { error: 'request_too_large' }, 413);
    }

    const rawBytes = new Uint8Array(await req.arrayBuffer());
    if (rawBytes.byteLength > MAX_REQUEST_BYTES) {
      return jsonResponse(req, { error: 'request_too_large' }, 413);
    }

    let body: { plan?: string; idempotency_key?: string };
    try {
      body = JSON.parse(new TextDecoder().decode(rawBytes));
    } catch {
      return jsonResponse(req, { error: 'invalid_json' }, 400);
    }

    if (body.plan !== 'monthly' && body.plan !== 'annual') {
      return jsonResponse(req, { error: 'plan_must_be_monthly_or_annual' }, 400);
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const appBaseUrl = Deno.env.get('APP_BASE_URL');
    const priceId = body.plan === 'monthly'
      ? Deno.env.get('STRIPE_PRICE_MONTHLY')
      : Deno.env.get('STRIPE_PRICE_ANNUAL');
    if (!stripeKey || !appBaseUrl || !priceId) {
      return jsonResponse(req, { error: 'billing_not_configured' }, 503);
    }

    let appUrl: URL;
    try {
      appUrl = new URL(appBaseUrl);
    } catch {
      return jsonResponse(req, { error: 'invalid_app_base_url' }, 503);
    }
    if (appUrl.protocol !== 'https:' && appUrl.hostname !== 'localhost') {
      return jsonResponse(req, { error: 'app_base_url_must_use_https' }, 503);
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return jsonResponse(req, { error: 'unauthorized' }, 401);
    const user = authData.user;

    const { data: subscriptionHistory, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('status,current_period_end,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (subscriptionError) return jsonResponse(req, { error: 'subscription_lookup_failed' }, 503);
    const previousSubscription = subscriptionHistory?.[0] ?? null;
    const activeSubscriptionRows = (subscriptionHistory ?? [])
      .filter((subscription) => ['active', 'trialing'].includes(subscription.status));
    for (const subscription of activeSubscriptionRows) {
      const periodEnd = typeof subscription.current_period_end === 'string'
        ? Date.parse(subscription.current_period_end)
        : Number.NaN;
      if (!Number.isFinite(periodEnd)) {
        return jsonResponse(req, { error: 'subscription_period_verification_failed' }, 503);
      }
      if (periodEnd > Date.now()) {
        return jsonResponse(req, { error: 'subscription_already_active' }, 409);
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
      return jsonResponse(req, { error: 'payment_provider_unavailable' }, 502);
    }

    let stripeResult: { url?: unknown; id?: unknown };
    try {
      stripeResult = await stripeResponse.json();
    } catch {
      return jsonResponse(req, { error: 'checkout_session_creation_failed' }, 502);
    }

    if (!stripeResponse.ok || typeof stripeResult?.url !== 'string') {
      console.error('Stripe checkout creation failed with status', stripeResponse.status);
      return jsonResponse(req, { error: 'checkout_session_creation_failed' }, 502);
    }

    return jsonResponse(req, { checkout_url: stripeResult.url, session_id: stripeResult.id });
  },
);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: buildCorsHeaders(req) });
  try {
    const response = await authenticatedHandler(req);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(buildCorsHeaders(req))) headers.set(key, value);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    console.error('create-checkout-session request failed', error instanceof Error ? error.message : 'unknown_error');
    return jsonResponse(req, { error: 'request_failed' }, 500);
  }
});