async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function getIpHash(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!ip) return "";
  const salt = env?.IP_SALT || env?.ADMIN_KEY || "";
  return (await sha256Hex(`${salt}:${ip}`)).slice(0, 24);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = String(body.id || "").trim();
  if (!/^[A-Za-z0-9]{6}$/.test(id)) {
    return Response.json({ error: "Invalid build ID" }, { status: 400 });
  }

  const build = await env.DB
    .prepare("SELECT id FROM builds WHERE id = ? AND unlisted = 0")
    .bind(id)
    .first();
  if (!build) return Response.json({ error: "Build not found" }, { status: 404 });

  const ipHash = await getIpHash(request, env);
  if (!ipHash) {
    return Response.json({ error: "Unable to verify client IP" }, { status: 400 });
  }

  if (body.undo) {
    await env.DB
      .prepare("DELETE FROM votes WHERE build_id = ? AND ip_hash = ?")
      .bind(id, ipHash)
      .run();
  } else {
    await env.DB
      .prepare("INSERT OR IGNORE INTO votes (build_id, ip_hash) VALUES (?, ?)")
      .bind(id, ipHash)
      .run();
  }

  const countRow = await env.DB
    .prepare("SELECT COUNT(*) AS total FROM votes WHERE build_id = ?")
    .bind(id)
    .first();
  const upvotes = Number(countRow?.total || 0);

  await env.DB
    .prepare("UPDATE builds SET upvotes = ? WHERE id = ?")
    .bind(upvotes, id)
    .run();

  return Response.json({ id, upvotes, voted: !body.undo });
}
