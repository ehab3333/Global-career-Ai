import { withSupabase } from 'npm:@supabase/server@^1';
import postgres from 'npm:postgres@3.4.7';

const databaseUrl = Deno.env.get('SUPABASE_DB_URL');
if (!databaseUrl) throw new Error('SUPABASE_DB_URL is required');
const sql = postgres(databaseUrl, { max: 1, prepare: false, connect_timeout: 10, idle_timeout: 5 });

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

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const appBaseUrl = Deno.env.get('APP_BASE_URL');
    if (!stripeKey || !appBaseUrl) return jsonResponse({ error: 'billing_not_configured' }, 503);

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

    const billingRows = await sql`
      SELECT stripe_customer_id
      FROM private.stripe_billing
      WHERE user_id = ${authData.user.id}
      LIMIT 1
    `;
    const customerId = billingRows[0]?.stripe_customer_id;
    if (typeof customerId !== 'string' || customerId.length === 0) {
      return jsonResponse({ error: 'stripe_customer_not_found' }, 404);
    }

    const form = new URLSearchParams();
    form.set('customer', customerId);
    form.set('return_url', new URL('/?section=account', appUrl).toString());

    let stripeResponse: Response;
    try {
      stripeResponse = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return jsonResponse({ error: 'payment_provider_unavailable' }, 502);
    }

    const result = await stripeResponse.json();
    if (!stripeResponse.ok || typeof result?.url !== 'string') {
      console.error('Stripe portal creation failed with status', stripeResponse.status);
      return jsonResponse({ error: 'billing_portal_creation_failed' }, 502);
    }

    return jsonResponse({ portal_url: result.url });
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
    console.error('create-billing-portal request failed', error instanceof Error ? error.message : 'unknown_error');
    return jsonResponse({ error: 'request_failed' }, 500);
  }
});