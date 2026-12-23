// delete-account: a signed-in user deletes their own account (required by the App Store and Google Play).
// Body: { confirm: "DELETE" }. Deploy with verify_jwt off like the other functions; the user is checked below.
// Deleting the auth user removes the profile and everything that hangs off it (logbook, documents, applications, posts).
// Bookings and purchases stay, unlinked from the account: they are financial records (5 years, see the privacy policy).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const BUCKETS = ["avatars", "documents", "listings"]; // files are stored under <user id>/

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const { confirm } = await req.json().catch(() => ({}));
    if (confirm !== "DELETE") return json({ error: "Not confirmed" }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /i, "");
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return json({ error: "Please sign in again" }, 401);

    const { data: profile, error: profileError } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (profile?.role === "admin") return json({ error: "Admin accounts can't be deleted here" }, 403);

    for (const bucket of BUCKETS) {
      // Always read from the start: each pass removes what it listed.
      for (;;) {
        const { data: files, error } = await db.storage.from(bucket).list(user.id, { limit: 100 });
        if (error) throw error;
        if (!files?.length) break;
        const { data: removed, error: removeError } = await db.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
        if (removeError) throw removeError;
        if (!removed?.length) throw new Error(`Could not remove files from ${bucket}`);
      }
    }

    const { error } = await db.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "Could not delete the account" }, 500);
  }
});
