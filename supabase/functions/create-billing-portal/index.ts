import { withSupabase } from 'npm:@supabase/server@^1';
import postgres from 'npm:postgres@3.4.7';

const databaseUrl = Deno.env.get('SUPABASE_DB_URL');
if (!databaseUrl) throw new Error('SUPABASE_DB_URL is required');
const sql = postgres(databaseUrl, { max: 1, prepare: false, connect_timeout: 10, idle_timeout: 5 });

const allowedOrigins = new Set([
  'https://global-career-ai.vercel.app',
]);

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

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const appBaseUrl = Deno.env.get('APP_BASE_URL');
    if (!stripeKey || !appBaseUrl) return jsonResponse(req, { error: 'billing_not_configured' }, 503);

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

    const billingRows = await sql`
      SELECT stripe_customer_id
      FROM private.stripe_billing
      WHERE user_id = ${authData.user.id}
      LIMIT 1
    `;
    const customerId = billingRows[0]?.stripe_customer_id;
    if (typeof customerId !== 'string' || customerId.length === 0) {
      return jsonResponse(req, { error: 'stripe_customer_not_found' }, 404);
    }

    const form = new URLSearchParams();
    form.set('customer', customerId);
    form.set('return_url', new URL('/#account', appUrl).toString());

    let stripeResponse: Response;
    try {
      stripeResponse = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': `portal:${authData.user.id}:${crypto.randomUUID()}`,
        },
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return jsonResponse(req, { error: 'payment_provider_unavailable' }, 502);
    }

    let result: { url?: unknown };
    try {
      result = await stripeResponse.json();
    } catch {
      return jsonResponse(req, { error: 'billing_portal_creation_failed' }, 502);
    }

    if (!stripeResponse.ok || typeof result?.url !== 'string') {
      console.error('Stripe portal creation failed with status', stripeResponse.status);
      return jsonResponse(req, { error: 'billing_portal_creation_failed' }, 502);
    }

    return jsonResponse(req, { portal_url: result.url });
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
    console.error('create-billing-portal request failed', error instanceof Error ? error.message : 'unknown_error');
    return jsonResponse(req, { error: 'request_failed' }, 500);
  }
});