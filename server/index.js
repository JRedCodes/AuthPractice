const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const PORT = process.env.PORT || 8080;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

if (!SUPABASE_URL) {
  // eslint-disable-next-line no-console
  console.error("Missing SUPABASE_URL in server/.env");
  process.exit(1);
}

if (!SUPABASE_SERVICE_KEY && !SUPABASE_ANON_KEY) {
  // eslint-disable-next-line no-console
  console.error("Missing SUPABASE_SERVICE_KEY (preferred) or SUPABASE_ANON_KEY in server/.env");
  process.exit(1);
}

const supabaseAuthClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY || SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});

const supabaseAdmin = SUPABASE_SERVICE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } })
  : null;

function getDbClient(accessToken) {
  if (supabaseAdmin) return supabaseAdmin;
  // Dev mode: enforce RLS using the user's JWT.
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

const app = express();

app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

async function requireUser(req, res, next) {
  try {
    const auth = req.header("authorization") || "";
    const match = auth.match(/^Bearer (.+)$/i);
    const token = match?.[1];

    if (!token) {
      return res.status(401).json({ error: "Missing Bearer token" });
    }

    const { data, error } = await supabaseAuthClient.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    req.user = data.user;
    req.accessToken = token;
    return next();
  } catch (e) {
    return res.status(500).json({ error: e?.message || String(e) });
  }
}

app.get("/me", requireUser, (req, res) => {
  const u = req.user;
  res.json({ id: u.id, email: u.email });
});

app.get("/profile", requireUser, async (req, res) => {
  const userId = req.user.id;
  const db = getDbClient(req.accessToken);
  const { data, error } = await db
    .from("profiles")
    .select("id,email,display_name,onboarded,created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (data) return res.json(data);

  // If the profile trigger wasn't in place when the user signed up (or failed),
  // create the profile row on-demand.
  const { data: created, error: createErr } = await db
    .from("profiles")
    .upsert(
      { id: userId, email: req.user.email, onboarded: false },
      { onConflict: "id" }
    )
    .select("id,email,display_name,onboarded,created_at")
    .maybeSingle();

  if (createErr) return res.status(500).json({ error: createErr.message });
  if (!created) return res.status(500).json({ error: "Profile could not be created" });
  return res.json(created);
});

app.post("/profile/onboard", requireUser, async (req, res) => {
  const userId = req.user.id;
  const display_name = String(req.body?.display_name || "").trim();

  if (!display_name) {
    return res.status(400).json({ error: "display_name is required" });
  }

  const db = getDbClient(req.accessToken);
  const { data, error } = await db
    .from("profiles")
    .update({ display_name, onboarded: true })
    .eq("id", userId)
    .select("id,email,display_name,onboarded,created_at")
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (data) return res.json(data);

  // If profile doesn't exist yet, create it as onboarded.
  const { data: created, error: createErr } = await db
    .from("profiles")
    .upsert(
      { id: userId, email: req.user.email, display_name, onboarded: true },
      { onConflict: "id" }
    )
    .select("id,email,display_name,onboarded,created_at")
    .maybeSingle();

  if (createErr) return res.status(500).json({ error: createErr.message });
  if (!created) return res.status(500).json({ error: "Profile could not be created" });
  return res.json(created);
});

app.get("/notes", requireUser, async (req, res) => {
  const userId = req.user.id;
  const db = getDbClient(req.accessToken);
  const { data, error } = await db
    .from("notes")
    .select("id,user_id,title,body,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json({ notes: data });
});

app.post("/notes", requireUser, async (req, res) => {
  const userId = req.user.id;
  const title = String(req.body?.title || "").trim();
  const body = req.body?.body == null ? null : String(req.body.body);

  if (!title) return res.status(400).json({ error: "title is required" });

  const db = getDbClient(req.accessToken);
  const { data, error } = await db
    .from("notes")
    .insert({ user_id: userId, title, body })
    .select("id,user_id,title,body,created_at")
    .single();

  if (error) return res.status(500).json({ error: error.message });
  return res.status(201).json({ note: data });
});

app.delete("/notes/:id", requireUser, async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });

  const db = getDbClient(req.accessToken);
  const { data, error } = await db
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: "Not found" });
  return res.json({ ok: true });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${PORT}`);
});

