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

  const delta = body.undo ? -1 : 1;
  await env.DB
    .prepare("UPDATE builds SET upvotes = MAX(0, upvotes + ?) WHERE id = ? AND unlisted = 0")
    .bind(delta, id)
    .run();

  const row = await env.DB.prepare("SELECT upvotes FROM builds WHERE id = ?").bind(id).first();
  if (!row) return Response.json({ error: "Build not found" }, { status: 404 });

  return Response.json({ id, upvotes: row.upvotes });
}
