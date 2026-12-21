const DAY_MS = 86400000;
const IDLE_TTL_MS = 90 * DAY_MS;
const HARD_TTL_MS = 180 * DAY_MS;
const KEY_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateSecureToken(len = 32) {
  const safeLen = Math.min(64, Math.max(16, Number(len) || 32));
  const bytes = new Uint8Array(safeLen);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < safeLen; i++) {
    out += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return out;
}

async function getAuthRole(request, env) {
  const key = (request.headers.get("x-admin-key") || "").trim();
  const master = String(env.ADMIN_KEY || "").trim();
  if (!key) return null;

  if (master && key === master) {
    return { role: "admin", label: "Owner" };
  }

  if (env.MOD_DB && master) {
    const keyHash = await sha256Hex(`${master}:${key}`);
    const row = await env.MOD_DB
      .prepare("SELECT id, label, role FROM mod_keys WHERE key_hash = ?")
      .bind(keyHash)
      .first();
    if (row) {
      return { role: row.role === "publisher" ? "publisher" : "mod", id: row.id, label: row.label };
    }
  }

  return null;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  const url = new URL(request.url);
  if (url.searchParams.get("whoami") === "1") {
    const auth = await getAuthRole(request, env);
    if (!auth) return Response.json({ error: "Invalid key" }, { status: 401 });
    return Response.json({ role: auth.role, label: auth.label });
  }

  const { results } = await env.DB
    .prepare("SELECT key, value FROM settings WHERE key IN ('publish_locked', 'lock_reason', 'banner_msg')")
    .all();

  const map = {};
  for (const row of results || []) map[row.key] = row.value;

  return Response.json({
    publishLocked: map.publish_locked === "1",
    lockReason: map.lock_reason || "",
    bannerMsg: map.banner_msg || "",
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  const auth = await getAuthRole(request, env);
  if (!auth || (auth.role !== "admin" && auth.role !== "mod")) {
    return Response.json({ error: "Staff key required" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const action = String(body.action || "");

  if (action === "save_banner") {
    const bannerMsg = String(body.bannerMsg || "").trim().slice(0, 180);
    await env.DB
      .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('banner_msg', ?)")
      .bind(bannerMsg)
      .run();
    return Response.json({ ok: true });
  }

  if (auth.role !== "admin") {
    return Response.json({ error: "Owner admin key required" }, { status: 401 });
  }

  if (action === "save_settings") {
    const locked = body.publishLocked ? "1" : "0";
    const lockReason = String(body.lockReason || "").trim().slice(0, 180);
    const bannerMsg = String(body.bannerMsg || "").trim().slice(0, 180);

    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('publish_locked', ?)").bind(locked),
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('lock_reason', ?)").bind(lockReason),
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('banner_msg', ?)").bind(bannerMsg),
    ]);

    return Response.json({ ok: true });
  }

  if (action === "clear_ratelimits") {
    await env.DB.prepare("DELETE FROM ratelimits").run();
    return Response.json({ ok: true, message: "All IP rate limits cleared." });
  }

  if (action === "purge_expired") {
    const now = Date.now();
    const res = await env.DB
      .prepare("DELETE FROM builds WHERE created_at < ? OR last_visited_at < ?")
      .bind(now - HARD_TTL_MS, now - IDLE_TTL_MS)
      .run();
    return Response.json({ ok: true, deleted: res?.meta?.changes || 0 });
  }

  if (action === "list_mod_keys") {
    if (!env.MOD_DB) return Response.json({ error: "MOD_DB binding missing" }, { status: 500 });
    const { results } = await env.MOD_DB
      .prepare("SELECT id, label, role, created_at FROM mod_keys ORDER BY created_at DESC")
      .all();
    return Response.json({ keys: results || [] });
  }

  if (action === "create_mod_key") {
    if (!env.MOD_DB) return Response.json({ error: "MOD_DB binding missing" }, { status: 500 });
    const master = String(env.ADMIN_KEY || "").trim();
    const label = (String(body.label || "").trim() || "Key").slice(0, 32);
    const role = body.role === "publisher" ? "publisher" : "mod";
    const prefix = role === "publisher" ? "pub_" : "mod_";
    const keyLen = Math.min(64, Math.max(16, Number(body.length) || 32));
    const id = generateSecureToken(16).slice(0, 8);
    const rawKey = `${prefix}${generateSecureToken(keyLen)}`;
    const keyHash = await sha256Hex(`${master}:${rawKey}`);

    await env.MOD_DB
      .prepare("INSERT INTO mod_keys (id, label, role, key_hash, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(id, label, role, keyHash, Date.now())
      .run();

    return Response.json({ ok: true, id, label, role, length: keyLen, rawKey });
  }

  if (action === "revoke_mod_key") {
    if (!env.MOD_DB) return Response.json({ error: "MOD_DB binding missing" }, { status: 500 });
    const id = String(body.id || "").trim();
    if (!/^[A-Za-z0-9]{8}$/.test(id)) {
      return Response.json({ error: "Invalid key ID" }, { status: 400 });
    }
    await env.MOD_DB.prepare("DELETE FROM mod_keys WHERE id = ?").bind(id).run();
    return Response.json({ ok: true, id });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
}
