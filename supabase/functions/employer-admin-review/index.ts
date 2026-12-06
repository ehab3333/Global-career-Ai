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
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);
  if (req.headers.get("origin") && req.headers.get("origin") !== allowedOrigin) {
    return reply({ error: "Origin not allowed." }, 403);
  }

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!url || !anon || !service) return reply({ error: "Review service is not configured." }, 500);
  if (!token || token === authHeader) return reply({ error: "Sign in is required." }, 401);

  const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return reply({ error: "Your session is invalid. Sign in again." }, 401);
  const actor = authData.user;
  if (actor.app_metadata?.role !== "admin") return reply({ error: "Administrator access is required." }, 403);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let body: { action?: string; entity_type?: string; entity_id?: string; decision?: string; note?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON request." }, 400); }

  if (body.action === "list") {
    const [orgResult, jobResult, auditResult] = await Promise.all([
      admin.from("employer_organizations")
        .select("id,legal_name,display_name,country,website,industry,verification_status,verification_notes,created_by,created_at,updated_at")
        .order("created_at", { ascending: false }).limit(200),
      admin.from("employer_jobs")
        .select("id,organization_id,created_by,title,description,country,city,work_mode,employment_type,experience_level,skills,status,created_at")
        .in("status", ["pending_review", "published", "rejected", "paused"])
        .order("created_at", { ascending: false }).limit(300),
      admin.from("employer_review_audit")
        .select("id,actor_user_id,entity_type,entity_id,action,previous_status,new_status,note,created_at")
        .order("created_at", { ascending: false }).limit(100),
    ]);
    if (orgResult.error || jobResult.error || auditResult.error) {
      console.error("Employer review queue load failed:", orgResult.error || jobResult.error || auditResult.error);
      return reply({ error: "Could not load employer review data." }, 500);
    }
    const organizations = orgResult.data ?? [];
    const orgIds = organizations.map((o: any) => o.id);
    let termsAcceptances: any[] = [];
    if (orgIds.length) {
      const termsResult = await admin.from("employer_terms_acceptances")
        .select("id,organization_id,user_id,terms_version,terms_text,accepted_at,acceptance_method,created_at")
        .in("organization_id", orgIds)
        .order("accepted_at", { ascending: false }).limit(500);
      if (termsResult.error) {
        console.error("Employer terms acceptance records load failed:", termsResult.error);
        return reply({ error: "Could not load company declaration records." }, 500);
      }
      termsAcceptances = termsResult.data ?? [];
    }
    const orgMap = new Map(organizations.map((o: any) => [o.id, o]));
    const jobs = (jobResult.data ?? []).map((j: any) => ({ ...j, organization: orgMap.get(j.organization_id) ?? null }));
    const counts = {
      pending_companies: organizations.filter((o: any) => o.verification_status === "pending").length,
      verified_companies: organizations.filter((o: any) => o.verification_status === "verified").length,
      rejected_companies: organizations.filter((o: any) => o.verification_status === "rejected").length,
      suspended_companies: organizations.filter((o: any) => o.verification_status === "suspended").length,
      pending_jobs: jobs.filter((j: any) => j.status === "pending_review").length,
      published_jobs: jobs.filter((j: any) => j.status === "published").length,
    };
    return reply({ organizations, jobs, audit: auditResult.data ?? [], terms_acceptances: termsAcceptances, counts });
  }

  if (body.action === "review") {
    const entityType = String(body.entity_type ?? "");
    const entityId = String(body.entity_id ?? "");
    const decision = String(body.decision ?? "");
    const note = String(body.note ?? "").trim();
    if (!["organization", "job"].includes(entityType)) return reply({ error: "Invalid review item type." }, 400);
    if (!uuidPattern.test(entityId)) return reply({ error: "Invalid review item ID." }, 400);
    if (note.length > 2000) return reply({ error: "The review note is too long (maximum 2000 characters)." }, 400);
    if (entityType === "organization" && !["verify", "reject", "suspend"].includes(decision)) return reply({ error: "Invalid company decision." }, 400);
    if (entityType === "job" && !["publish", "reject"].includes(decision)) return reply({ error: "Invalid job decision." }, 400);
    if (["verify", "reject", "suspend"].includes(decision) && note.length < 8) return reply({ error: "Add a verification basis or clear review reason (at least 8 characters)." }, 400);

    const { data, error } = await admin.rpc("admin_review_employer_entity", {
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_decision: decision,
      p_note: note,
      p_actor_user_id: actor.id,
    });
    if (error) {
      console.error("Employer review action failed:", error.code ?? "database_error");
      return reply({ error: "The review action could not be completed." }, 400);
    }
    return reply(data ?? { ok: true });
  }

  return reply({ error: "Unsupported action." }, 400);
});