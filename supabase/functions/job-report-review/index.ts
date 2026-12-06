import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://global-career-ai.vercel.app",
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
  if (req.headers.get("origin") && req.headers.get("origin") !== "https://global-career-ai.vercel.app") {
    return reply({ error: "Origin not allowed." }, 403);
  }

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!url || !anon || !service) return reply({ error: "Review service is not configured." }, 500);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

  let body: {
    action?: string;
    status?: string;
    report_id?: string;
    resolution_note?: string;
    moderation_action?: string;
    batch_size?: number;
    company_name?: string;
    job_title?: string;
    job_url?: string;
    organization_id?: string;
    employer_job_id?: string;
    complaint_type?: string;
    details?: string;
    requested_amount?: number | string;
    requested_currency?: string;
    evidence_url?: string;
    complaint_id?: string;
    company_action?: string;
  } = {};
  try {
    body = await req.json();
  } catch {
    return reply({ error: "Invalid JSON request." }, 400);
  }

  let actor: any = null;
  const cronToken = req.headers.get("x-cron-token");
  if (cronToken) {
    const { data: validCronToken, error: cronAuthError } = await admin.rpc("verify_job_link_cron_token", { p_token: cronToken });
    if (cronAuthError || validCronToken !== true) return reply({ error: "Invalid scheduled-check authorization." }, 401);
    if (body.action !== "check_links") return reply({ error: "Scheduled credentials may only run link checks." }, 403);
  } else {
    if (!token || token === authHeader) return reply({ error: "Sign in is required." }, 401);
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Your session is invalid. Sign in again." }, 401);
    actor = authData.user;
    if (body.action !== "submit_employer_complaint" && actor.app_metadata?.role !== "admin") {
      return reply({ error: "Administrator access is required." }, 403);
    }
  }

  if (body.action === "submit_employer_complaint") {
    const companyName = String(body.company_name ?? "").trim().slice(0, 200);
    const complaintType = String(body.complaint_type ?? "");
    const details = String(body.details ?? "").trim();
    const jobTitle = String(body.job_title ?? "").trim().slice(0, 300) || null;
    const jobUrl = String(body.job_url ?? "").trim().slice(0, 1000) || null;
    const evidenceUrl = String(body.evidence_url ?? "").trim().slice(0, 1000) || null;
    const orgId = String(body.organization_id ?? "");
    const employerJobId = String(body.employer_job_id ?? "");
    const allowedTypes = ["applicant_fee", "fake_job", "impersonation", "payment_or_bank_details", "identity_document_misuse", "misleading_offer", "harassment_or_threats", "other"];
    const validWebUrl = (value: string | null) => {
      if (!value) return true;
      try {
        const u = new URL(value);
        return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password;
      } catch {
        return false;
      }
    };
    if (companyName.length < 2) return reply({ error: "Enter the company or recruiter name." }, 400);
    if (!allowedTypes.includes(complaintType)) return reply({ error: "Choose a valid complaint reason." }, 400);
    if (details.length < 20 || details.length > 4000) return reply({ error: "Describe what happened in at least 20 characters (maximum 4000)." }, 400);
    if ((orgId && !uuidPattern.test(orgId)) || (employerJobId && !uuidPattern.test(employerJobId))) return reply({ error: "Invalid company or job reference." }, 400);
    if (!validWebUrl(jobUrl) || !validWebUrl(evidenceUrl)) return reply({ error: "Links must be valid HTTP or HTTPS URLs." }, 400);

    const { count, error: rateError } = await admin.from("employer_complaints")
      .select("id", { count: "exact", head: true })
      .eq("reporter_user_id", actor.id)
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    if (rateError) return reply({ error: "Could not validate complaint submission limits." }, 500);
    if ((count ?? 0) >= 5) return reply({ error: "You have reached the limit of 5 company complaints in 24 hours. Contact support if this is an urgent safety issue." }, 429);

    const amount = body.requested_amount === undefined || body.requested_amount === null || body.requested_amount === "" ? null : Number(body.requested_amount);
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 1000000000)) return reply({ error: "Enter a valid requested amount." }, 400);

    const { data: complaint, error: insertError } = await admin.from("employer_complaints").insert({
      reporter_user_id: actor.id,
      organization_id: orgId || null,
      employer_job_id: employerJobId || null,
      company_name: companyName,
      job_title: jobTitle,
      job_url: jobUrl,
      complaint_type: complaintType,
      details,
      requested_amount: amount,
      requested_currency: String(body.requested_currency ?? "").trim().slice(0, 12) || null,
      evidence_url: evidenceUrl,
      risk_level: ["applicant_fee", "fake_job", "impersonation", "payment_or_bank_details", "harassment_or_threats"].includes(complaintType) ? "high" : "normal",
    }).select("id,status,created_at").single();
    if (insertError) {
      console.error("Employer complaint submission failed:", insertError.code ?? "database_error");
      return reply({ error: "Your complaint could not be submitted. Please try again." }, 400);
    }
    return reply({ ok: true, complaint });
  }

  if (body.action === "list") {
    const { data: reports, error } = await admin.from("job_listing_reports")
      .select("id,job_id,reporter_user_id,reason,details,reported_job_title,reported_company,reported_url,status,created_at,reviewed_by,reviewed_at,resolution_note")
      .order("created_at", { ascending: false }).limit(200);
    if (error) {
      console.error("Report list failed:", error.code ?? "database_error");
      return reply({ error: "Could not load reports." }, 500);
    }
    const counts = { pending_review: 0, under_review: 0, resolved: 0, dismissed: 0 };
    const { data: allStatuses, error: statsError } = await admin.from("job_listing_reports").select("status");
    if (statsError) return reply({ error: "Could not load report statistics." }, 500);
    for (const row of allStatuses ?? []) if (Object.hasOwn(counts, row.status)) counts[row.status as keyof typeof counts]++;

    const jobIds = [...new Set((reports ?? []).map((r) => r.job_id).filter(Boolean))];
    let jobs: any[] = [];
    if (jobIds.length) {
      const { data, error: jobsError } = await admin.from("jobs")
        .select("id,title,job_title,employer,company_name,country,city,source_name,source_url,apply_url,job_url,status,moderation_status,last_verified_at")
        .in("id", jobIds);
      if (jobsError) return reply({ error: "Could not load linked job records." }, 500);
      jobs = data ?? [];
    }
    const jobMap = new Map(jobs.map((j) => [j.id, j]));

    const reportIds = (reports ?? []).map((r) => r.id);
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

    const { data: employerComplaints, error: employerComplaintError } = await admin.from("employer_complaints")
      .select("id,reporter_user_id,organization_id,employer_job_id,company_name,job_title,job_url,complaint_type,details,requested_amount,requested_currency,evidence_url,status,risk_level,created_at,reviewed_by,reviewed_at,resolution_note")
      .order("created_at", { ascending: false }).limit(200);
    if (employerComplaintError) return reply({ error: "Could not load employer complaints." }, 500);

    const complaintIds = (employerComplaints ?? []).map((c) => c.id);
    let complaintAuditRows: any[] = [];
    if (complaintIds.length) {
      const { data: rows, error: complaintAuditError } = await admin.from("employer_complaint_audit")
        .select("id,complaint_id,actor_user_id,action,previous_status,new_status,company_previous_status,company_new_status,note,created_at")
        .in("complaint_id", complaintIds).order("created_at", { ascending: false });
      if (complaintAuditError) return reply({ error: "Could not load employer complaint history." }, 500);
      complaintAuditRows = rows ?? [];
    }
    const complaintAuditMap = new Map<string, any[]>();
    for (const item of complaintAuditRows) {
      const history = complaintAuditMap.get(item.complaint_id) ?? [];
      history.push(item);
      complaintAuditMap.set(item.complaint_id, history);
    }

    const orgIds = [...new Set((employerComplaints ?? []).map((c) => c.organization_id).filter(Boolean))];
    let linkedOrganizations: any[] = [];
    if (orgIds.length) {
      const { data: orgRows, error: orgError } = await admin.from("employer_organizations")
        .select("id,legal_name,display_name,country,verification_status,website").in("id", orgIds);
      if (orgError) return reply({ error: "Could not load linked company details." }, 500);
      linkedOrganizations = orgRows ?? [];
    }
    const orgMap = new Map(linkedOrganizations.map((o) => [o.id, o]));

    const { data: allEmployerOrganizations, error: allOrganizationsError } = await admin.from("employer_organizations")
      .select("id,legal_name,display_name,country,verification_status").order("display_name").limit(500);
    if (allOrganizationsError) return reply({ error: "Could not load company records for complaint matching." }, 500);

    const employerComplaintCounts = { pending_review: 0, under_review: 0, resolved: 0, dismissed: 0 };
    for (const c of employerComplaints ?? []) if (Object.hasOwn(employerComplaintCounts, c.status)) employerComplaintCounts[c.status as keyof typeof employerComplaintCounts]++;

    return reply({
      reports: (reports ?? []).map((r) => ({ ...r, job: r.job_id ? jobMap.get(r.job_id) ?? null : null, audit_history: auditMap.get(r.id) ?? [] })),
      counts,
      employer_complaints: (employerComplaints ?? []).map((c) => ({
        ...c,
        organization: c.organization_id ? orgMap.get(c.organization_id) ?? null : null,
        audit_history: complaintAuditMap.get(c.id) ?? [],
      })),
      employer_complaint_counts: employerComplaintCounts,
      employer_organizations_for_linking: allEmployerOrganizations ?? [],
    });
  }

  if (body.action === "source_quality") {
    const { data: sources, error: sourceError } = await admin.from("job_sources")
      .select("id,name,source_type,source_category,source_url,terms_url,is_enabled,sync_status,last_sync_at,last_sync_count,source_class,source_identity_status,source_review_note,source_reviewed_at")
      .order("name");
    if (sourceError) return reply({ error: "Could not load source registry." }, 500);

    const { data: statsRows, error: statsError } = await admin.rpc("get_job_source_quality_stats");
    if (statsError) return reply({ error: "Could not load source job statistics." }, 500);

    const stats = new Map<string, any>((statsRows ?? []).map((row: any) => [row.source_name, {
      total: Number(row.total_jobs),
      active: Number(row.active_jobs),
      suspended: Number(row.suspended_jobs),
      reachable: Number(row.reachable_jobs),
      redirected: Number(row.redirected_jobs),
      not_found: Number(row.not_found_jobs),
      access_blocked: Number(row.access_blocked_jobs),
      server_error: Number(row.server_error_jobs),
      not_checked: Number(row.not_checked_jobs),
    }]));

    const checkedJobs: any[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: page, error: checkedJobsError } = await admin.from("jobs")
        .select("source_name,apply_link_status,apply_link_checked_at")
        .eq("status", "active").eq("moderation_status", "clear")
        .range(offset, offset + 999);
      if (checkedJobsError) return reply({ error: "Could not load link-check progress." }, 500);
      checkedJobs.push(...(page ?? []));
      if (!page || page.length < 1000) break;
    }

    const progress = new Map<string, any>();
    for (const job of checkedJobs) {
      const key = job.source_name || "Unknown";
      const item = progress.get(key) ?? { eligible: 0, checked: 0, pending: 0, reachable: 0, redirected: 0, not_found: 0, access_blocked: 0, server_error: 0, invalid_url: 0, check_error: 0, last_checked_at: null };
      item.eligible++;
      if (job.apply_link_checked_at) {
        item.checked++;
        if (!item.last_checked_at || new Date(job.apply_link_checked_at).getTime() > new Date(item.last_checked_at).getTime()) {
          item.last_checked_at = job.apply_link_checked_at;
        }
      } else {
        item.pending++;
      }
      const status = job.apply_link_status || "not_checked";
      if (Object.prototype.hasOwnProperty.call(item, status)) item[status]++;
      progress.set(key, item);
    }

    const sourceRows = (sources ?? []).map((s) => {
      const progressRow = progress.get(s.name) ?? (s.name === "United States USAJOBS" ? progress.get("USAJOBS") : undefined);
      const sourceClass = s.name === "United States USAJOBS" && progressRow ? "official_government_portal" : s.source_class;
      return {
        ...s,
        source_class: sourceClass,
        job_stats: stats.get(s.name) ?? { total: 0, active: 0, suspended: 0, reachable: 0, redirected: 0, not_found: 0, access_blocked: 0, server_error: 0, not_checked: 0 },
        link_progress: progressRow ?? { eligible: 0, checked: 0, pending: 0, reachable: 0, redirected: 0, not_found: 0, access_blocked: 0, server_error: 0, invalid_url: 0, check_error: 0, last_checked_at: null },
      };
    });

    const totals = [...progress.values()].reduce((sum: any, item: any) => {
      for (const key of ["eligible", "checked", "pending", "reachable", "redirected", "not_found", "access_blocked", "server_error", "invalid_url", "check_error"]) {
        sum[key] += item[key];
      }
      if (item.last_checked_at && (!sum.last_checked_at || new Date(item.last_checked_at).getTime() > new Date(sum.last_checked_at).getTime())) {
        sum.last_checked_at = item.last_checked_at;
      }
      return sum;
    }, { eligible: 0, checked: 0, pending: 0, reachable: 0, redirected: 0, not_found: 0, access_blocked: 0, server_error: 0, invalid_url: 0, check_error: 0, last_checked_at: null });

    return reply({ sources: sourceRows, progress: totals });
  }

  if (body.action === "check_links") {
    const batchSize = Math.min(Math.max(Number(body.batch_size) || 10, 1), 10);
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: jobs, error: queueError } = await admin.from("jobs")
      .select("id,title,source_name,apply_url,job_url,apply_link_checked_at")
      .eq("status", "active").eq("moderation_status", "clear")
      .or(`apply_link_checked_at.is.null,apply_link_checked_at.lt.${cutoff}`)
      .order("apply_link_checked_at", { ascending: true, nullsFirst: true })
      .limit(batchSize);
    if (queueError) return reply({ error: "Could not load link-check queue." }, 500);

    const isSafePublicUrl = (value: string) => {
      try {
        const u = new URL(value);
        if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return false;
        if (u.port && !["80", "443"].includes(u.port)) return false;
        const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
        if (!host.includes(".") || ["localhost"].includes(host) ||
            /\.(local|localhost|internal|test|invalid|example)$/.test(host) || host.includes(":")) return false;
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
          const parts = host.split(".").map(Number);
          if (parts.some((n) => n < 0 || n > 255)) return false;
          return false;
        }
        return true;
      } catch {
        return false;
      }
    };

    const checkOne = async (rawUrl: string) => {
      if (!isSafePublicUrl(rawUrl)) return { status: "invalid_url", httpStatus: null, finalUrl: null, error: "URL is not an allowed public HTTP(S) address." };
      let current = rawUrl;
      let wasRedirected = false;
      for (let hop = 0; hop < 5; hop++) {
        if (!isSafePublicUrl(current)) return { status: "invalid_url", httpStatus: null, finalUrl: current, error: "Redirect target is not an allowed public URL." };
        let response: Response;
        try {
          response = await fetch(current, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "GlobalCareerAI-LinkHealth/1.0" } });
          if (response.status === 405 || response.status === 501) {
            await response.body?.cancel().catch(() => {});
            response = await fetch(current, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "GlobalCareerAI-LinkHealth/1.0", "Range": "bytes=0-0" } });
          }
        } catch (e) {
          return { status: "check_error", httpStatus: null, finalUrl: current, error: String(e).slice(0, 500) };
        }
        const code = response.status;
        if ([301, 302, 303, 307, 308].includes(code)) {
          const location = response.headers.get("location");
          await response.body?.cancel().catch(() => {});
          if (!location) return { status: "redirected", httpStatus: code, finalUrl: current, error: "Redirect response did not include a Location header." };
          if (hop === 4) return { status: "redirected", httpStatus: code, finalUrl: current, error: "Redirect limit reached." };
          try {
            current = new URL(location, current).toString();
          } catch {
            return { status: "invalid_url", httpStatus: code, finalUrl: current, error: "Invalid redirect target." };
          }
          wasRedirected = true;
          continue;
        }
        await response.body?.cancel().catch(() => {});
        if (code >= 200 && code < 300) return { status: wasRedirected ? "redirected" : "reachable", httpStatus: code, finalUrl: current, error: null };
        if (code === 404 || code === 410) return { status: "not_found", httpStatus: code, finalUrl: current, error: "The application page returned a not-found or gone response." };
        if (code === 401 || code === 403 || code === 429) return { status: "access_blocked", httpStatus: code, finalUrl: current, error: "The host blocked automated checking or rate-limited the request; this does not prove the job is invalid." };
        if (code >= 500) return { status: "server_error", httpStatus: code, finalUrl: current, error: "The destination server returned a server error." };
        return { status: "check_error", httpStatus: code, finalUrl: current, error: "Unexpected HTTP response." };
      }
      return { status: "redirected", httpStatus: null, finalUrl: current, error: "Redirect limit reached." };
    };

    const results: any[] = [];
    for (const job of jobs ?? []) {
      const target = job.apply_url || job.job_url;
      const result = await checkOne(String(target ?? ""));
      const checkedAt = new Date().toISOString();
      const history = await admin.from("job_link_check_history").insert({
        job_id: job.id,
        checked_at: checkedAt,
        check_status: result.status,
        http_status: result.httpStatus,
        final_url: result.finalUrl,
        error_message: result.error,
        check_method: "HEAD with bounded GET fallback",
      });
      if (history.error) return reply({ error: "Link check ran but could not write audit history." }, 500);
      const update = await admin.from("jobs").update({
        apply_link_status: result.status,
        apply_link_checked_at: checkedAt,
        apply_link_http_status: result.httpStatus,
        apply_link_final_url: result.finalUrl,
        apply_link_error: result.error,
      }).eq("id", job.id);
      if (update.error) return reply({ error: "Link check history saved but job status update failed." }, 500);
      results.push({ job_id: job.id, title: job.title, source: job.source_name, ...result, checked_at: checkedAt });
    }
    const summary = results.reduce((acc: Record<string, number>, r: any) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});
    return reply({ checked: results.length, summary, results, note: "HTTP reachability is not proof that a vacancy is genuine or still open. Blocked and temporary errors are not treated as broken links. No job is automatically deleted or suspended." });
  }

  if (body.action === "link_employer_complaint") {
    const complaintId = String(body.complaint_id ?? "");
    const organizationId = String(body.organization_id ?? "");
    const note = String(body.resolution_note ?? "").trim();
    if (!uuidPattern.test(complaintId) || !uuidPattern.test(organizationId)) return reply({ error: "Invalid complaint or company record ID." }, 400);
    if (note.length < 8 || note.length > 2000) return reply({ error: "Explain the identity check used to link the company (at least 8 characters)." }, 400);
    const { data, error } = await admin.rpc("admin_link_employer_complaint", {
      p_complaint_id: complaintId,
      p_organization_id: organizationId,
      p_actor_user_id: actor.id,
      p_note: note,
    });
    if (error) {
      console.error("Employer complaint linking failed:", error.code ?? "database_error");
      return reply({ error: "Company record could not be linked." }, 400);
    }
    return reply(data ?? { ok: true });
  }

  if (body.action === "review_employer_complaint") {
    const complaintId = String(body.complaint_id ?? "");
    const status = String(body.status ?? "");
    const companyAction = String(body.company_action ?? "none");
    const note = String(body.resolution_note ?? "").trim();
    if (!uuidPattern.test(complaintId)) return reply({ error: "Invalid complaint ID." }, 400);
    if (!["under_review", "resolved", "dismissed"].includes(status)) return reply({ error: "Invalid complaint status." }, 400);
    if (!["none", "suspend_company", "reinstate_company"].includes(companyAction)) return reply({ error: "Invalid company action." }, 400);
    if (note.length < 8 || note.length > 2000) return reply({ error: "A review note of at least 8 characters is required." }, 400);
    if (companyAction === "suspend_company" && status !== "resolved" && status !== "under_review") return reply({ error: "A company can only be suspended while a complaint is actively investigated or confirmed." }, 400);
    if (companyAction === "reinstate_company" && status !== "dismissed") return reply({ error: "A reinstatement request must follow a dismissed or unsubstantiated complaint." }, 400);
    const { data, error } = await admin.rpc("admin_review_employer_complaint", {
      p_complaint_id: complaintId,
      p_actor_user_id: actor.id,
      p_new_status: status,
      p_company_action: companyAction,
      p_resolution_note: note,
    });
    if (error) {
      console.error("Employer complaint review failed:", error.code ?? "database_error");
      return reply({ error: "Complaint review could not be saved." }, 400);
    }
    return reply(data ?? { ok: true });
  }

  if (body.action === "review") {
    const reportId = String(body.report_id ?? "");
    const status = String(body.status ?? "");
    const note = String(body.resolution_note ?? "").trim();
    const moderationAction = String(body.moderation_action ?? "none");
    if (!uuidPattern.test(reportId)) return reply({ error: "Invalid report ID." }, 400);
    if (!["under_review", "resolved", "dismissed"].includes(status)) return reply({ error: "Invalid report status." }, 400);
    if (!["none", "suspend", "restore"].includes(moderationAction)) return reply({ error: "Invalid moderation action." }, 400);
    if (note.length > 2000) return reply({ error: "The review note is too long (maximum 2000 characters)." }, 400);
    if (["resolved", "dismissed"].includes(status) && note.length < 8) return reply({ error: "Add a clear resolution note (at least 8 characters)." }, 400);

    const { data, error } = await admin.rpc("admin_review_job_report", {
      p_report_id: reportId,
      p_actor_user_id: actor.id,
      p_new_status: status,
      p_resolution_note: note,
      p_moderation_action: moderationAction,
    });
    if (error) {
      console.error("Job report review failed:", error.code ?? "database_error");
      return reply({ error: "Review could not be saved." }, 400);
    }
    return reply(data ?? { ok: true });
  }

  return reply({ error: "Unsupported action." }, 400);
});