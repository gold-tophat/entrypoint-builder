const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const LDNOOBW_BASE = "https://raw.githubusercontent.com/LDNOOBWV2/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words_V2/main/data"
const LDNOOBW_LANGS = [
  "af", "sq", "dz", "am", "ar", "hy", "rop", "az", "eu", "be", "bg", "my",
  "kh", "ca", "ceb", "zh", "hr", "cs", "da", "nl", "en", "eo", "et", "fil",
  "fi", "fr", "gd", "gl", "de", "el", "yid", "hi", "hu", "is", "it", "id",
  "ja", "kab", "tlh", "ko", "la", "lv", "lt", "mk", "ms", "ml", "mt", "mi",
  "mr", "mn", "no", "fa", "pih", "piy", "pl", "pt", "ro", "ru", "sm", "sr",
  "sk", "sl", "es", "sv", "ta", "te", "tet", "th", "to", "tr", "uk", "uz",
  "vi", "cy", "zu",
];

const ENTRYPOINT_ALLOWLIST = new Set([
  "assault", "assassin", "shotgun", "kill", "killer", "killing",
  "die", "dead", "death", "hell", "damn", "god", "shoot", "shooter",
  "snipe", "sniper", "bomb", "explosive", "stealth", "loud", "solo",
  "duo", "trio", "squad", "legend", "ironman", "speedrun", "meta",
  "unique", "hacker", "thief", "mercenary", "engineer", "infiltrator",
  "juggernaut", "breacher", "commando", "specialist", "technician",
  "pistol", "rifle", "smg", "heavy", "knife", "blade", "blood",
  "con", "put", "mal", "son", "pro", "top", "bot", "bit", "cut",
]);

const ALLOWED_TAGS = new Set([
  "Stealth",
  "Loud",
  "Mixed",
  "Legend",
  "Ironman",
  "No Armor",
  "Solo",
  "Duo",
  "Trio",
  "Squad",
  "Speedrun",
  "Unique",
  "Meta",
]);

let cachedExternal = null;
let cachedExternalAt = 0;

async function getKeyRole(request, env) {
  const key = (
    request.headers.get("x-admin-key") ||
    request.headers.get("x-bypass-key") ||
    ""
  ).trim();
  const master = String(env.ADMIN_KEY || "").trim();
  if (!key) return null;
  if (master && key === master) return "admin";
  if (env.MOD_DB && master) {
    const keyHash = await sha256Hex(`${master}:${key}`);
    const row = await env.MOD_DB
      .prepare("SELECT role FROM mod_keys WHERE key_hash = ?")
      .bind(keyHash)
      .first();
    if (row) return row.role === "publisher" ? "publisher" : "mod";
  }
  return null;
}

async function getExternalWordList() {
  const now = Date.now();
  if (cachedExternal && now - cachedExternalAt < 86400000) {
    return cachedExternal;
  }

  try {
    const responses = await Promise.all(
      LDNOOBW_LANGS.map((lang) =>
        fetch(`${LDNOOBW_BASE}/${lang}.txt`, {
          cf: { cacheTtl: 86400, cacheEverything: true },
        })
          .then((r) => (r.ok ? r.text() : ""))
          .catch(() => "")
      )
    );

    const words = new Set();
    const phrases = [];

    for (const body of responses) {
      if (!body) continue;
      for (const line of body.split(/\r?\n/)) {
        const w = line.trim().toLowerCase();
        if (!w || w.length < 3 || ENTRYPOINT_ALLOWLIST.has(w)) continue;
        if (/\s/.test(w)) {
          phrases.push(w);
        } else {
          words.add(w);
        }
      }
    }

    if (words.size > 0) {
      cachedExternal = { words, phrases };
      cachedExternalAt = now;
      return cachedExternal;
    }
  } catch {}

  return cachedExternal || { words: new Set(), phrases: [] };
}

function getCustomBlockedWords(env) {
  if (typeof env?.BLOCKED_WORDS === "string" && env.BLOCKED_WORDS.trim()) {
    return env.BLOCKED_WORDS.split(",")
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w && !ENTRYPOINT_ALLOWLIST.has(w));
  }
  return [];
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[1!|]/g, "i")
    .replace(/0/g, "o")
    .replace(/[$5]/g, "s")
    .replace(/7/g, "t");
}

function containsProfanity(text, customWords, external) {
  if (!text) return false;
  const rawLower = String(text).toLowerCase();
  const deLeet = normalizeText(text);
  const spaced = deLeet.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const collapsed = deLeet.replace(/[^\p{L}]+/gu, "");
  const tokens = spaced.split(" ").filter(Boolean);

  for (const tok of tokens) {
    if (!ENTRYPOINT_ALLOWLIST.has(tok) && external.words.has(tok)) return true;
  }

  for (const phrase of external.phrases) {
    if (spaced.includes(phrase) || rawLower.includes(phrase)) return true;
  }

  for (const word of customWords) {
    if (tokens.includes(word)) return true;
    if (word.length >= 5 && collapsed.includes(word)) return true;
  }

  return false;
}

const DAY_MS = 86400000;
const IDLE_TTL_MS = 90 * DAY_MS;
const HARD_TTL_MS = 180 * DAY_MS;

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

async function makeShortId(str, len = 6) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  const bytes = new Uint8Array(buf);
  let id = "";
  for (let i = 0; i < len; i++) {
    id += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return id;
}

async function cleanupExpiredBuilds(db) {
  const now = Date.now();
  const idleCutoff = now - IDLE_TTL_MS;
  const hardCutoff = now - HARD_TTL_MS;
  const oldBucket = Math.floor(now / DAY_MS) - 2;

  await db
    .prepare("DELETE FROM builds WHERE created_at < ? OR last_visited_at < ?")
    .bind(hardCutoff, idleCutoff)
    .run();

  await db
    .prepare("DELETE FROM votes WHERE build_id NOT IN (SELECT id FROM builds)")
    .run();

  await db
    .prepare("DELETE FROM ratelimits WHERE bucket < ?")
    .bind(oldBucket)
    .run();
}


async function checkRateLimit(db, ipHash, maxPerDay = 5) {
  const key = ipHash || "unknown";
  const bucket = Math.floor(Date.now() / DAY_MS);
  const row = await db
    .prepare("SELECT count FROM ratelimits WHERE ip_hash = ? AND bucket = ?")
    .bind(key, bucket)
    .first();

  if (row && row.count >= maxPerDay) return false;

  await db
    .prepare(
      "INSERT INTO ratelimits (ip_hash, bucket, count) VALUES (?, ?, 1) ON CONFLICT(ip_hash, bucket) DO UPDATE SET count = count + 1"
    )
    .bind(key, bucket)
    .run();
  return true;
}

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  const now = Date.now();
  const hardCutoff = now - HARD_TTL_MS;
  const idleCutoff = now - IDLE_TTL_MS;

  if (typeof waitUntil === "function") {
    waitUntil(cleanupExpiredBuilds(env.DB));
  }

  const url = new URL(request.url);
  const adminKey = request.headers.get("x-admin-key") || "";
  const role = await getKeyRole(request, env);
  const isAdmin = role === "admin" || role === "mod";

  if (url.searchParams.get("admin") === "1") {
    if (!isAdmin) {
      return Response.json({ error: "Invalid admin key" }, { status: 401 });
    }
    const includeUnlisted = url.searchParams.get("unlisted") === "1";
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const where = includeUnlisted ? ["1 = 1"] : ["unlisted = 0"];
    const params = [];

    if (q) {
      where.push("(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(starter) LIKE ? OR LOWER(id) LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    const sql = `SELECT id, title, author, mode, starter, tags, notes, unlisted, upvotes, created_at
                 FROM builds WHERE ${where.join(" AND ")} ORDER BY created_at DESC LIMIT 200`;
    const { results } = await env.DB.prepare(sql).bind(...params).all();
    const builds = (results || []).map((r) => ({
      ...r,
      tags: JSON.parse(r.tags || "[]"),
    }));
    return Response.json({ builds });
  }

  const singleId = (url.searchParams.get("id") || "").trim();
  if (singleId) {
    if (!/^[A-Za-z0-9]{6}$/.test(singleId)) {
      return Response.json({ error: "Invalid build ID" }, { status: 400 });
    }
    const row = await env.DB
      .prepare("SELECT id, code FROM builds WHERE id = ? AND created_at >= ? AND last_visited_at >= ?")
      .bind(singleId, hardCutoff, idleCutoff)
      .first();

    if (!row) return Response.json({ error: "Build not found or expired" }, { status: 404 });

    if (typeof waitUntil === "function") {
      waitUntil(
        env.DB
          .prepare("UPDATE builds SET last_visited_at = ? WHERE id = ?")
          .bind(now, singleId)
          .run()
      );
    }
    return Response.json({ id: row.id, code: row.code });
  }

  const viewerIpHash = await getIpHash(request, env);
  const mode = url.searchParams.get("mode");
  const rawTags = (url.searchParams.get("tags") || url.searchParams.get("tag") || "").trim();
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const sort = url.searchParams.get("sort") === "new" ? "new" : "top";

  const where = ["unlisted = 0", "created_at >= ?", "last_visited_at >= ?"];
  const params = [hardCutoff, idleCutoff];

  if (mode === "legacy" || mode === "fc") {
    where.push("mode = ?");
    params.push(mode);
  }

  if (rawTags) {
    for (const t of rawTags.split(",")) {
      const clean = t.trim();
      if (clean && ALLOWED_TAGS.has(clean)) {
        where.push("tags LIKE ?");
        params.push(`%"${clean}"%`);
      }
    }
  }

  if (q) {
    where.push("(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(starter) LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const orderBy = sort === "new" ? "created_at DESC" : "upvotes DESC, created_at DESC";
  const sql = `SELECT id, title, author, mode, starter, tags, notes, code, upvotes, created_at, ip_hash
               FROM builds WHERE ${where.join(" AND ")} ORDER BY ${orderBy} LIMIT 50`;

  const { results } = await env.DB.prepare(sql).bind(...params).all();
  const builds = (results || []).map(({ ip_hash, ...r }) => ({
    ...r,
    tags: JSON.parse(r.tags || "[]"),
    canDelete: Boolean(viewerIpHash && ip_hash && ip_hash === viewerIpHash),
  }));

  return Response.json({ builds });
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawCode = typeof body.code === "string" ? body.code.trim() : "";
  if (!rawCode || rawCode.length > 4096) {
    return Response.json({ error: "Invalid build code" }, { status: 400 });
  }

  let parsed;
  try {
    parsed = JSON.parse(rawCode);
  } catch {
    return Response.json({ error: "Build code must be valid JSON" }, { status: 400 });
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return Response.json({ error: "Malformed build payload" }, { status: 400 });
  }

  const mode = parsed.mode === "fc" ? "fc" : "legacy";
  const starter = mode === "fc" ? parsed.startPerk : parsed.startClass;
  if (typeof starter !== "string" || !starter.trim() || !Array.isArray(parsed.sel)) {
    return Response.json({ error: "Build is missing a starting class/perk" }, { status: 400 });
  }

  const unlisted = body.unlisted ? 1 : 0;
  if (!unlisted && parsed.cares) {
    return Response.json({ error: "Sandbox (:3) builds cannot be published publicly" }, { status: 400 });
  }

  if (!unlisted) {
    const { results: cfgRows } = await env.DB
      .prepare("SELECT key, value FROM settings WHERE key IN ('publish_locked', 'lock_reason')")
      .all();
    const cfg = Object.fromEntries((cfgRows || []).map((r) => [r.key, r.value]));
    if (cfg.publish_locked === "1") {
      const role = await getKeyRole(request, env);
      if (!role) {
        return Response.json(
          { error: cfg.lock_reason || "Community build publishing is currently locked." },
          { status: 403 }
        );
      }
    }
  }

  const cleanStarter = starter.trim().slice(0, 40);
  const cleanSel = parsed.sel
    .filter((item) => Array.isArray(item) && item.length >= 1 && item.length <= 2)
    .map((item) => item.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 500))
    .filter((item) => item.length >= 1)
    .slice(0, 120);

  const cleanCode = JSON.stringify(
    mode === "fc"
      ? {
          ver: 1,
          mode: "fc",
          startPerk: cleanStarter,
          cares: Boolean(parsed.cares),
          sel: cleanSel,
          combat: Array.isArray(parsed.combat)
            ? [...new Set(parsed.combat.map((c) => String(c).trim().slice(0, 32)).filter(Boolean))].slice(0, 20)
            : [],
        }
      : {
          ver: 1,
          mode: "legacy",
          startClass: cleanStarter,
          legends: Boolean(parsed.legends),
          cares: Boolean(parsed.cares),
          sel: cleanSel,
        }
  );

  const title = (String(body.title || "").trim() || `${cleanStarter} Build`).slice(0, 48);
  const author = (String(body.author || "").trim() || "Anonymous").slice(0, 24);
  const notes = String(body.notes || "").trim().slice(0, 220);

  const customWords = getCustomBlockedWords(env);
  const external = unlisted ? { words: new Set(), phrases: [] } : await getExternalWordList();

  if (
    !unlisted &&
    (containsProfanity(title, customWords, external) ||
      containsProfanity(author, customWords, external) ||
      containsProfanity(notes, customWords, external))
  ) {
    return Response.json(
      { error: "Keep the build title, author name, and notes clean." },
      { status: 400 }
    );
  }

  const now = Date.now();
  const hardCutoff = now - HARD_TTL_MS;
  const idleCutoff = now - IDLE_TTL_MS;

  if (unlisted) {
    const existing = await env.DB
      .prepare("SELECT id FROM builds WHERE unlisted = 1 AND code = ? AND created_at >= ? AND last_visited_at >= ? LIMIT 1")
      .bind(cleanCode, hardCutoff, idleCutoff)
      .first();
    if (existing) {
      const origin = new URL(request.url).origin;
      return Response.json({ id: existing.id, url: `${origin}/b/${existing.id}` });
    }
  }

  const ipHash = await getIpHash(request, env);
  const allowed = await checkRateLimit(env.DB, ipHash, unlisted ? 25 : 5);
  if (!allowed) {
    return Response.json(
      { error: "Daily upload limit reached (5 builds/day) — try again tomorrow" },
      { status: 429 }
    );
  }

  const tags = Array.isArray(body.tags)
    ? [...new Set(body.tags.filter((t) => ALLOWED_TAGS.has(t)))].slice(0, 4)
    : [];

  let id = await makeShortId(unlisted ? cleanCode : `${cleanCode}:${title}:${author}:${now}`, 6);
  const clash = await env.DB.prepare("SELECT id FROM builds WHERE id = ?").bind(id).first();
  if (clash) {
    id = await makeShortId(`${id}:${Math.random()}`, 6);
  }

  await env.DB
    .prepare(
      "INSERT INTO builds (id, title, author, mode, starter, tags, notes, code, unlisted, upvotes, created_at, last_visited_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)"
    )
    .bind(id, title, author, mode, cleanStarter, JSON.stringify(tags), notes, cleanCode, unlisted, now, now, ipHash)
    .run();

  if (typeof waitUntil === "function") {
    waitUntil(cleanupExpiredBuilds(env.DB));
  }

  const origin = new URL(request.url).origin;
  return Response.json({ id, url: `${origin}/b/${id}` });
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) return Response.json({ error: "DB binding missing" }, { status: 500 });

  const adminKey = request.headers.get("x-admin-key") || "";
  const role = await getKeyRole(request, env);
  const isAdmin = role === "admin" || role === "mod";

  const url = new URL(request.url);
  let ids = [];
  const singleId = (url.searchParams.get("id") || "").trim();

  if (singleId) {
    ids = [singleId];
  } else {
    try {
      const body = await request.json();
      if (Array.isArray(body?.ids)) ids = body.ids.map((x) => String(x).trim());
    } catch {}
  }

  ids = [...new Set(ids)].filter((id) => /^[A-Za-z0-9]{6}$/.test(id)).slice(0, 100);
  if (!ids.length) {
    return Response.json({ error: "No valid build IDs provided" }, { status: 400 });
  }

  if (isAdmin) {
    const placeholders = ids.map(() => "?").join(",");
    await env.DB.prepare(`DELETE FROM builds WHERE id IN (${placeholders})`).bind(...ids).run();
    return Response.json({ deleted: true, count: ids.length, ids });
  }

  if (ids.length > 1) {
    return Response.json({ error: "Unauthorized bulk delete" }, { status: 403 });
  }

  const row = await env.DB.prepare("SELECT ip_hash FROM builds WHERE id = ?").bind(ids[0]).first();
  if (!row) return Response.json({ error: "Build not found" }, { status: 404 });

  const viewerIpHash = await getIpHash(request, env);
  if (!row.ip_hash || row.ip_hash !== viewerIpHash) {
    return Response.json({ error: "Only the original author IP can delete this build" }, { status: 403 });
  }

  await env.DB.prepare("DELETE FROM builds WHERE id = ?").bind(ids[0]).run();
  return Response.json({ deleted: true, count: 1, ids });
}
