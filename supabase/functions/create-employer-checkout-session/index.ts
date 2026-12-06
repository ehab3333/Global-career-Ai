import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://global-career-ai.vercel.app",
]);

const MAX_REQUEST_BYTES = 2_048;

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowOrigin = allowedOrigins.has(origin) ? origin : "https://global-career-ai.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

function reply(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: buildCorsHeaders(req) });
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: buildCorsHeaders(req) });
  if (req.method !== "POST") return reply(req, { error: "method_not_allowed" }, 405);

  const origin = req.headers.get("origin");
  if (origin && !allowedOrigins.has(origin)) return reply(req, { error: "origin_not_allowed" }, 403);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  const appBaseUrl = Deno.env.get("APP_BASE_URL") ?? "";
  if (!url || !anonKey || !serviceKey || !stripeKey || !appBaseUrl) {
    return reply(req, { error: "employer_billing_not_configured" }, 503);
  }

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return reply(req, { error: "authentication_required" }, 401);

  const declaredLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    return reply(req, { error: "request_too_large" }, 413);
  }

  const rawBytes = new Uint8Array(await req.arrayBuffer());
  if (rawBytes.byteLength > MAX_REQUEST_BYTES) {
    return reply(req, { error: "request_too_large" }, 413);
  }

  let body: { organization_id?: unknown; plan?: unknown; idempotency_key?: unknown };
  try {
    body = JSON.parse(new TextDecoder().decode(rawBytes));
  } catch {
    return reply(req, { error: "invalid_json" }, 400);
  }

  const organizationId = typeof body.organization_id === "string" ? body.organization_id : "";
  const plan = body.plan;
  if (!uuidPattern.test(organizationId)) return reply(req, { error: "invalid_organization_id" }, 400);
  if (plan !== "monthly" && plan !== "annual") return reply(req, { error: "invalid_plan" }, 400);

  let appUrl: URL;
  try {
    appUrl = new URL(appBaseUrl);
  } catch {
    return reply(req, { error: "invalid_app_base_url" }, 503);
  }
  if (appUrl.protocol !== "https:" && appUrl.hostname !== "localhost") {
    return reply(req, { error: "app_base_url_must_use_https" }, 503);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return reply(req, { error: "invalid_session" }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: context, error: contextError } = await admin.rpc("get_employer_checkout_context", {
    p_organization_id: organizationId,
    p_actor_user_id: authData.user.id,
  });
  if (contextError) {
    const message = contextError.message ?? "";
    console.error("Employer checkout context lookup failed:", contextError.code ?? "database_error");
    if (/subscription period verification failed/i.test(message)) {
      return reply(req, { error: "subscription_period_verification_failed" }, 503);
    }
    if (/verified organization|membership required/i.test(message)) {
      return reply(req, { error: "employer_authorization_failed" }, 403);
    }
    return reply(req, { error: "employer_billing_verification_unavailable" }, 503);
  }
  if (!context?.ok) return reply(req, { error: "employer_authorization_failed" }, 403);
  if (context.active === true) return reply(req, { error: "employer_subscription_already_active" }, 409);

  const priceId = plan === "monthly"
    ? Deno.env.get("STRIPE_EMPLOYER_PRICE_MONTHLY")
    : Deno.env.get("STRIPE_EMPLOYER_PRICE_ANNUAL");
  if (!priceId) return reply(req, { error: "employer_price_not_configured" }, 503);

  const trialClaimId = plan === "monthly" && context.has_previous_subscription !== true
    ? crypto.randomUUID()
    : null;
  if (trialClaimId) {
    const { data: claim, error: claimError } = await admin.rpc("acquire_employer_trial_claim", {
      p_organization_id: organizationId,
      p_actor_user_id: authData.user.id,
      p_claim_id: trialClaimId,
    });
    if (claimError) {
      console.error("Employer trial reservation failed:", claimError.code ?? "database_error");
      return reply(req, { error: "employer_trial_reservation_unavailable" }, 503);
    }
    if (claim?.acquired !== true) {
      return reply(req, { error: "employer_trial_already_reserved_or_used" }, 409);
    }
  }

  const successUrl = new URL("/", appUrl);
  successUrl.hash = "employerPortal";
  successUrl.searchParams.set("employer_billing", "success");
  successUrl.searchParams.set("session_id", "{CHECKOUT_SESSION_ID}");
  const cancelUrl = new URL("/", appUrl);
  cancelUrl.hash = "employerPortal";
  cancelUrl.searchParams.set("employer_billing", "canceled");

  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", successUrl.toString());
  form.set("cancel_url", cancelUrl.toString());
  form.set("client_reference_id", organizationId);
  form.set("metadata[organization_id]", organizationId);
  form.set("metadata[plan]", plan);
  form.set("subscription_data[metadata][organization_id]", organizationId);
  form.set("subscription_data[metadata][plan]", plan);

  if (typeof context.provider_customer_id === "string" && context.provider_customer_id) {
    form.set("customer", context.provider_customer_id);
  } else if (authData.user.email) {
    form.set("customer_email", authData.user.email);
  }

  if (trialClaimId) {
    form.set("subscription_data[trial_period_days]", "30");
    form.set("subscription_data[metadata][trial_claim_id]", trialClaimId);
    form.set("metadata[trial_claim_id]", trialClaimId);
  }
  form.set("expires_at", String(Math.floor(Date.now() / 1000) + 31 * 60));

  const requestId = typeof body.idempotency_key === "string" && /^[0-9a-f-]{36}$/i.test(body.idempotency_key)
    ? body.idempotency_key
    : crypto.randomUUID();

  let stripeResponse: Response;
  try {
    stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `${organizationId}:${plan}:${requestId}`,
      },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return reply(req, { error: "payment_provider_unavailable" }, 502);
  }

  let stripeResult: { id?: unknown; url?: unknown; error?: unknown };
  try {
    stripeResult = await stripeResponse.json();
  } catch {
    console.error("Employer Stripe checkout returned a non-JSON response");
    return reply(req, { error: "checkout_session_reconciliation_pending" }, 503);
  }

  if (!stripeResponse.ok) {
    if (trialClaimId && stripeResponse.status >= 400 && stripeResponse.status < 500) {
      await admin.rpc("release_employer_trial_claim", {
        p_organization_id: organizationId,
        p_claim_id: trialClaimId,
      });
    }
    console.error("Employer Stripe checkout failed with status", stripeResponse.status);
    return reply(req, { error: "checkout_session_creation_failed" }, 502);
  }

  if (typeof stripeResult?.url !== "string" || typeof stripeResult?.id !== "string") {
    return reply(req, { error: "checkout_session_creation_failed" }, 502);
  }

  if (trialClaimId) {
    const { data: attached, error: attachError } = await admin.rpc("attach_employer_trial_checkout_session", {
      p_organization_id: organizationId,
      p_claim_id: trialClaimId,
      p_checkout_session_id: stripeResult.id,
    });
    if (attachError || attached !== true) {
      console.error("Employer checkout session claim attachment failed:", attachError?.code ?? "claim_mismatch");
      return reply(req, { error: "checkout_session_reconciliation_pending" }, 503);
    }
  }

  return reply(req, { checkout_url: stripeResult.url, session_id: stripeResult.id });
});