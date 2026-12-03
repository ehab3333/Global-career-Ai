import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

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
  let body: { action?: string; status?: string; report_id?: string; resolution_note?: string; moderation_action?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON request." }, 400); }

  if (body.action === "list") {
    const { data: reports, error } = await admin.from("job_listing_reports")
      .select("id,job_id,reporter_user_id,reason,details,reported_job_title,reported_company,reported_url,status,created_at,reviewed_by,reviewed_at,resolution_note")
      .order("created_at", { ascending: false }).limit(200);
    if (error) {
      console.error("Report list failed:", error);
      return reply({ error: "Could not load reports." }, 500);
    }
    const counts = { pending_review: 0, under_review: 0, resolved: 0, dismissed: 0 };
    const { data: allStatuses, error: statsError } = await admin.from("job_listing_reports").select("status");
    if (statsError) return reply({ error: "Could not load report statistics." }, 500);
    for (const row of allStatuses ?? []) if (Object.hasOwn(counts, row.status)) counts[row.status as keyof typeof counts]++;
    const jobIds = [...new Set((reports ?? []).map(r => r.job_id).filter(Boolean))];
    let jobs: any[] = [];
    if (jobIds.length) {
      const { data, error: jobsError } = await admin.from("jobs")
        .select("id,title,job_title,employer,company_name,country,city,source_name,source_url,apply_url,job_url,status,moderation_status,last_verified_at")
        .in("id", jobIds);
      if (jobsError) return reply({ error: "Could not load linked job records." }, 500);
      jobs = data ?? [];
    }
    const jobMap = new Map(jobs.map(j => [j.id, j]));
    const reportIds = (reports ?? []).map(r => r.id);
    let auditRows: any[] = [];
    if (reportIds.length) {
      const { data: auditData, error: auditError } = await admin.from("job_moderation_audit")
        .select("id,report_id,actor_user_id,action,previous_moderation_status,new_moderation_status,reason,created_at")
        .in("report_id", reportIds).order("created_at", { ascending: false });
      if (auditError) return reply({ error: "Could not load review history." }, 500);
      auditRows = auditData ?? [];
    }
    const auditMap = new Map<string, any[]>();
    for (const item of auditRows) {
      const current = auditMap.get(item.report_id) ?? [];
      current.push(item);
      auditMap.set(item.report_id, current);
    }
    return reply({
      reports: (reports ?? []).map(r => ({
        ...r,
        job: r.job_id ? jobMap.get(r.job_id) ?? null : null,
        audit_history: auditMap.get(r.id) ?? [],
      })),
      counts,
    });
  }

  if (body.action === "review") {
    const reportId = String(body.report_id ?? "");
    const status = String(body.status ?? "");
    const note = String(body.resolution_note ?? "").trim();
    const moderationAction = String(body.moderation_action ?? "none");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId))
      return reply({ error: "Invalid report ID." }, 400);
    if (!["under_review", "resolved", "dismissed"].includes(status))
      return reply({ error: "Invalid report status." }, 400);
    if (!["none", "suspend", "restore"].includes(moderationAction))
      return reply({ error: "Invalid moderation action." }, 400);
    if (note.length > 2000) return reply({ error: "The review note is too long (maximum 2000 characters)." }, 400);
    if (["resolved", "dismissed"].includes(status) && note.length < 8)
      return reply({ error: "Add a clear resolution note (at least 8 characters)." }, 400);

    const { data, error } = await admin.rpc("admin_review_job_report", {
      p_report_id: reportId,
      p_actor_user_id: actor.id,
      p_new_status: status,
      p_resolution_note: note,
      p_moderation_action: moderationAction,
    });
    if (error) {
      const safeMessage = error.message || "Review could not be saved.";
      return reply({ error: safeMessage }, 400);
    }
    return reply(data ?? { ok: true });
  }

  return reply({ error: "Unsupported action." }, 400);
});