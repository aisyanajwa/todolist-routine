// MyRoutine: keeps Google Calendar access alive.
// action "store":   saves the user's Google refresh token (called once after sign-in)
// action "refresh": returns a fresh Google access token
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    try {
      const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
      if (keys.default) key = keys.default;
    } catch (_) { /* use legacy key */ }
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });

    const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user }, error: authErr } = await admin.auth.getUser(jwt);
    if (authErr || !user) return json({ error: "unauthorized" }, 401);

    const { action, refresh_token } = await req.json();

    if (action === "store") {
      if (!refresh_token) return json({ error: "missing token" }, 400);
      const { error } = await admin.from("google_tokens")
        .upsert({ user_id: user.id, refresh_token, updated_at: new Date().toISOString() });
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === "refresh") {
      const { data: row } = await admin.from("google_tokens")
        .select("refresh_token").eq("user_id", user.id).maybeSingle();
      if (!row) return json({ error: "reauth" }, 401);
      const r = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
          client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
          refresh_token: row.refresh_token,
          grant_type: "refresh_token",
        }),
      });
      const t = await r.json();
      if (!r.ok) {
        if (t.error === "invalid_grant") await admin.from("google_tokens").delete().eq("user_id", user.id);
        return json({ error: "reauth" }, 401);
      }
      return json({ access_token: t.access_token, expires_in: t.expires_in });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
