// Tesli — admin user management (runs on Supabase Edge Functions).
// Creating sign-in accounts needs the service-role key, which must never be in the browser,
// so the admin panel calls this function. Every action except "status" and the one-time
// "bootstrap" requires the caller to be an active MAIN admin.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const PERMS = ["orders", "clients", "menu", "reports"];
const ROLES = ["main", "support", "staff"];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cleanPerms(role: string, perms: unknown): string[] {
  if (role !== "support" || !Array.isArray(perms)) return [];
  return [...new Set(perms.filter((p) => PERMS.includes(String(p))).map(String))];
}

async function adminCount(): Promise<number> {
  const { count, error } = await db.from("admins").select("*", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

async function callerMain(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: row } = await db.from("admins").select("user_id,email,role,active").eq("user_id", data.user.id).maybeSingle();
  return row && row.active && row.role === "main" ? row : null;
}

async function log(actor: { user_id: string; email: string } | null, action: string, rowId: string, details: unknown) {
  await db.from("audit_log").insert({
    actor: actor?.user_id ?? null, actor_email: actor?.email ?? null,
    action, table_name: "admins", row_id: rowId, details,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const action = String(body.action || "");

  try {
    // ---------- public: does the panel still need first-time setup? ----------
    if (action === "status") return json({ needs_setup: (await adminCount()) === 0 });

    // ---------- one-time: create the very first MAIN admin ----------
    if (action === "bootstrap") {
      if ((await adminCount()) > 0) return json({ error: "Setup already done. Ask the main admin for an account." }, 403);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!email.includes("@") || password.length < 8) return json({ error: "Valid email and a password of 8+ characters are required." }, 400);
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      const { error: e2 } = await db.from("admins").insert({
        user_id: data.user.id, email, full_name: String(body.full_name || "").slice(0, 80) || null, role: "main",
      });
      if (e2) { await db.auth.admin.deleteUser(data.user.id); return json({ error: e2.message }, 400); }
      await log({ user_id: data.user.id, email }, "bootstrap", data.user.id, { role: "main" });
      return json({ ok: true });
    }

    // ---------- everything below: main admin only ----------
    const me = await callerMain(req);
    if (!me) return json({ error: "Only the main admin can manage admins." }, 403);

    if (action === "create") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const role = String(body.role || "");
      if (!email.includes("@")) return json({ error: "Valid email required." }, 400);
      if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);
      if (!ROLES.includes(role)) return json({ error: "Unknown role." }, 400);
      const permissions = cleanPerms(role, body.permissions);
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      const { error: e2 } = await db.from("admins").insert({
        user_id: data.user.id, email, role, permissions,
        full_name: String(body.full_name || "").slice(0, 80) || null,
      });
      if (e2) { await db.auth.admin.deleteUser(data.user.id); return json({ error: e2.message }, 400); }
      await log(me, "create", data.user.id, { email, role, permissions });
      return json({ ok: true, user_id: data.user.id });
    }

    if (action === "reset_password") {
      const userId = String(body.user_id || "");
      const password = String(body.password || "");
      if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);
      const { data: target } = await db.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
      if (!target) return json({ error: "Admin not found." }, 404);
      const { error } = await db.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      await log(me, "reset_password", userId, {});
      return json({ ok: true });
    }

    if (action === "delete") {
      const userId = String(body.user_id || "");
      if (userId === me.user_id) return json({ error: "You cannot delete your own account." }, 400);
      const { data: target } = await db.from("admins").select("user_id,email,role").eq("user_id", userId).maybeSingle();
      if (!target) return json({ error: "Admin not found." }, 404);
      const { error } = await db.auth.admin.deleteUser(userId); // admins row is removed by ON DELETE CASCADE
      if (error) return json({ error: error.message }, 400);
      await log(me, "delete", userId, target);
      return json({ ok: true });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
