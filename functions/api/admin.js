const DAY_MS = 86400000;
const IDLE_TTL_MS = 90 * DAY_MS;
const HARD_TTL_MS = 180 * DAY_MS;

function isAuthorized(request, env) {
  const key = request.headers.get("x-admin-key") || "";
  return Boolean(env.ADMIN_KEY && key && key === env.ADMIN_KEY);
}

export async function onRequestGet({ env }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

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
  if (!isAuthorized(request, env)) {
    return Response.json({ error: "Invalid admin key" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const action = String(body.action || "");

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

  return Response.json({ error: "Unknown action" }, { status: 400 });
}
