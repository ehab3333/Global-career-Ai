import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://global-career-ai.vercel.app",
]);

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
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");

  if (!url || !anonKey || !serviceKey) return reply(req, { error: "service_not_configured" }, 503);
  if (!token || token === authorization) return reply(req, { error: "authentication_required" }, 401);

  let body: { job_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply(req, { error: "invalid_json" }, 400);
  }
  const jobId = typeof body.job_id === "string" ? body.job_id : "";
  if (!uuidPattern.test(jobId)) return reply(req, { error: "invalid_job_id" }, 400);

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return reply(req, { error: "invalid_session" }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("submit_employer_job_for_review", {
    p_job_id: jobId,
    p_actor_user_id: authData.user.id,
  });

  if (error) {
    const message = error.message ?? "";
    if (/subscription required/i.test(message)) return reply(req, { error: "employer_subscription_required" }, 403);
    if (/verified employer|declaration acceptance|membership required/i.test(message)) {
      return reply(req, { error: "employer_requirements_not_met" }, 403);
    }
    if (/draft job not found/i.test(message)) return reply(req, { error: "draft_not_found_or_not_owned" }, 404);
    console.error("Employer job submission rejected:", error.code ?? "database_error");
    return reply(req, { error: "job_submission_failed" }, 409);
  }

  return reply(req, data && typeof data === "object" ? data as Record<string, unknown> : { ok: true });
});