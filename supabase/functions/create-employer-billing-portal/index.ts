import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://global-career-ai.vercel.app";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== allowedOrigin) return reply({ error: "origin_not_allowed" }, 403);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  const appBaseUrl = Deno.env.get("APP_BASE_URL") ?? "";
  if (!url || !anonKey || !serviceKey || !stripeKey || !appBaseUrl) {
    return reply({ error: "employer_billing_not_configured" }, 503);
  }

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return reply({ error: "authentication_required" }, 401);

  let body: { organization_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply({ error: "invalid_json" }, 400);
  }
  const organizationId = typeof body.organization_id === "string" ? body.organization_id : "";
  if (!uuidPattern.test(organizationId)) return reply({ error: "invalid_organization_id" }, 400);

  let appUrl: URL;
  try {
    appUrl = new URL(appBaseUrl);
  } catch {
    return reply({ error: "invalid_app_base_url" }, 503);
  }
  if (appUrl.protocol !== "https:" && appUrl.hostname !== "localhost") {
    return reply({ error: "app_base_url_must_use_https" }, 503);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return reply({ error: "invalid_session" }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: context, error: contextError } = await admin.rpc("get_employer_checkout_context", {
    p_organization_id: organizationId,
    p_actor_user_id: authData.user.id,
  });
  if (contextError) {
    console.error("Employer billing portal authorization failed:", contextError.code ?? "database_error");
    if (/verified organization|membership required/i.test(contextError.message ?? "")) {
      return reply({ error: "employer_authorization_failed" }, 403);
    }
    return reply({ error: "employer_billing_verification_unavailable" }, 503);
  }
  if (!context?.ok) return reply({ error: "employer_authorization_failed" }, 403);
  if (typeof context.provider_customer_id !== "string" || !context.provider_customer_id) {
    return reply({ error: "employer_billing_customer_not_found" }, 404);
  }

  const returnUrl = new URL("/?section=employer", appUrl).toString();
  const form = new URLSearchParams();
  form.set("customer", context.provider_customer_id);
  form.set("return_url", returnUrl);

  let stripeResponse: Response;
  try {
    stripeResponse = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `employer-portal:${organizationId}:${crypto.randomUUID()}`,
      },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return reply({ error: "payment_provider_unavailable" }, 502);
  }

  const stripeResult = await stripeResponse.json();
  if (!stripeResponse.ok || typeof stripeResult?.url !== "string") {
    console.error("Employer Stripe billing portal failed with status", stripeResponse.status);
    return reply({ error: "billing_portal_creation_failed" }, 502);
  }
  return reply({ portal_url: stripeResult.url });
});
