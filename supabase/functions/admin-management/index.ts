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

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!supabaseUrl || !anonKey || !serviceKey) {
    console.error("Admin management function is missing required Supabase environment variables.");
    return reply({ error: "Admin management is not configured on the server." }, 500);
  }
  if (!token || token === authHeader) return reply({ error: "A valid signed-in session is required." }, 401);

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return reply({ error: "Your session is invalid or expired. Sign in again." }, 401);

  const actor = authData.user;
  if (actor.app_metadata?.role !== "admin" || actor.app_metadata?.admin_level !== "super_admin") {
    return reply({ error: "Only a Super Admin can manage administrator accounts." }, 403);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: { action?: string; email?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON request." }, 400); }
  const action = String(body.action ?? "");

  async function getAllUsers() {
    const users: any[] = [];
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      const batch = data.users ?? [];
      users.push(...batch);
      if (batch.length < 1000) break;
    }
    return users;
  }

  if (action === "list") {
    try {
      const users = await getAllUsers();
      const admins = users
        .filter((u) => u.app_metadata?.role === "admin")
        .map((u) => ({
          id: u.id,
          email: u.email ?? "",
          admin_level: u.app_metadata?.admin_level === "super_admin" ? "super_admin" : "admin",
          created_at: u.created_at,
        }))
        .sort((a, b) => a.email.localeCompare(b.email));
      return reply({ admins });
    } catch (error) {
      console.error("Could not list administrator accounts:", error);
      return reply({ error: "Could not load administrator accounts." }, 500);
    }
  }

  if (action !== "grant" && action !== "revoke") return reply({ error: "Unsupported admin action." }, 400);
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply({ error: "Enter a valid account email address." }, 400);
  }

  try {
    const users = await getAllUsers();
    const target = users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (!target) return reply({ error: "No account exists with this email. Ask the person to create and verify an account first." }, 404);

    if (action === "grant") {
      if (target.id === actor.id) return reply({ error: "Your Super Admin account is already active." }, 400);
      if (target.app_metadata?.role === "admin") return reply({ error: "This account is already an administrator." }, 409);
      const nextMetadata = { ...(target.app_metadata ?? {}), role: "admin", admin_level: "admin" };
      const { error } = await admin.auth.admin.updateUserById(target.id, { app_metadata: nextMetadata });
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_logs").insert({
        actor_user_id: actor.id, action: "admin_granted", target_user_id: target.id,
        target_email: target.email ?? email, target_admin_level: "admin",
      });
      if (auditError) console.error("Admin grant audit insert failed:", auditError);
      return reply({ ok: true, message: "Administrator access granted. The new administrator must sign out and sign in again.", email: target.email, admin_level: "admin" });
    }

    if (target.id === actor.id) return reply({ error: "You cannot revoke your own Super Admin access here." }, 400);
    if (target.app_metadata?.role !== "admin") return reply({ error: "This account is not an administrator." }, 409);
    if (target.app_metadata?.admin_level === "super_admin") {
      const superAdmins = users.filter((u) => u.app_metadata?.role === "admin" && u.app_metadata?.admin_level === "super_admin");
      if (superAdmins.length <= 1) return reply({ error: "The last Super Admin cannot be removed." }, 409);
    }
    const nextMetadata = { ...(target.app_metadata ?? {}) };
    delete nextMetadata.role;
    delete nextMetadata.admin_level;
    const { error } = await admin.auth.admin.updateUserById(target.id, { app_metadata: nextMetadata });
    if (error) throw error;
    const { error: auditError } = await admin.from("admin_audit_logs").insert({
      actor_user_id: actor.id, action: "admin_revoked", target_user_id: target.id,
      target_email: target.email ?? email,
      target_admin_level: target.app_metadata?.admin_level === "super_admin" ? "super_admin" : "admin",
    });
    if (auditError) console.error("Admin revoke audit insert failed:", auditError);
    return reply({ ok: true, message: "Administrator access revoked. The account must sign in again for the new permissions to take effect.", email: target.email });
  } catch (error) {
    console.error("Admin management operation failed:", error);
    return reply({ error: "The administrator change could not be completed." }, 500);
  }
});