async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getAuthRole(request, env) {
  const key = (request.headers.get("x-admin-key") || "").trim();
  if (!key) return null;

  if (env.ADMIN_KEY && key === env.ADMIN_KEY) {
    return { role: "admin", label: "Owner" };
  }

  if (env.MOD_DB && env.ADMIN_KEY) {
    const keyHash = await sha256Hex(`${env.ADMIN_KEY}:${key}`);
    const row = await env.MOD_DB
      .prepare("SELECT id, label FROM mod_keys WHERE key_hash = ?")
      .bind(keyHash)
      .first();
    if (row) {
      return { role: "mod", id: row.id, label: row.label };
    }
  }

  return null;
}
