const SVG_NS = "http://www.w3.org/2000/svg";
const PNG_PROXY = "https://wsrv.nl/?url=";

const DAY_MS = 86400000;
const IDLE_TTL_MS = 90 * DAY_MS;
const HARD_TTL_MS = 180 * DAY_MS;

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function encodeCode(jsonStr) {
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function expandRanges(sel) {
  if (!Array.isArray(sel)) return [];
  const out = [];
  for (const r of sel) {
    if (!Array.isArray(r) || r.length === 0) continue;
    const start = Number(r[0]);
    const end = r.length === 1 ? start : Number(r[1]);
    if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) continue;
    for (let i = start; i <= end; i++) out.push(`node_${i}`);
  }
  return out;
}

function buildFacets(w = 1200, h = 630, cols = 16, rows = 9) {
  const pts = [];
  for (let r = 0; r <= rows; r++) {
    const row = [];
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols;
      const edgeY = r === 0 || r === rows;
      const h1 = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const h2 = Math.sin(r * 269.5 + c * 183.3) * 43758.5453;
      const jx = edgeX ? 0 : (h1 - Math.floor(h1) - 0.5) * (w / cols) * 0.65;
      const jy = edgeY ? 0 : (h2 - Math.floor(h2) - 0.5) * (h / rows) * 0.65;
      row.push([Math.round((c * w) / cols + jx), Math.round((r * h) / rows + jy)]);
    }
    pts.push(row);
  }
  const tri = (p1, p2, p3, seed) => {
    const cx = (p1[0] + p2[0] + p3[0]) / 3;
    const cy = (p1[1] + p2[1] + p3[1]) / 3;
    const grad = (cx / w) * 0.55 + (cy / h) * 0.45;
    const h3 = Math.sin(seed * 91.7) * 43758.5453;
    const t = Math.min(1, Math.max(0, grad + (h3 - Math.floor(h3) - 0.5) * 0.06));
    const fill = `rgb(${Math.round(58 - t * 38)},${Math.round(61 - t * 40)},${Math.round(68 - t * 43)})`;
    return `<polygon points="${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}" fill="${fill}" stroke="${fill}" stroke-width="0.7"/>`;
  };
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
      if ((r + c) % 2 === 0) {
        out.push(tri(a, b, e, r * 31 + c * 7), tri(a, e, d, r * 31 + c * 7 + 1));
      } else {
        out.push(tri(a, b, d, r * 31 + c * 7), tri(b, e, d, r * 31 + c * 7 + 1));
      }
    }
  }
  return out.join("");
}

function buildSvg(title, lines, nodes, edges, selSet, rootId) {
  const facetEls = buildFacets();
  const titleFontSize = title.length > 26 ? 24 : title.length > 21 ? 28 : 32;
  const textRows = lines
    .slice(0, 11)
    .map((line, i) => `<text x="58" y="${150 + i * 36}" font-family="sans-serif" font-size="22" fill="#22252a">${esc(line)}</text>`)
    .join("");

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of Object.values(nodes)) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }

  const boxX = 520, boxY = 45, boxW = 640, boxH = 540;
  const spanX = Math.max(maxX - minX, 0.001), spanY = Math.max(maxY - minY, 0.001);
  const scale = Math.min(boxW / spanX, boxH / spanY);
  const offX = boxX + (boxW - spanX * scale) / 2;
  const offY = boxY + (boxH - spanY * scale) / 2;
  const px = (x) => offX + (x - minX) * scale;
  const py = (y) => offY + (y - minY) * scale;

  const edgeEls = edges
    .map(([a, b]) => {
      const na = nodes[a], nb = nodes[b];
      if (!na || !nb) return "";
      const on = selSet.has(a) && selSet.has(b);
      return `<line x1="${px(na.x)}" y1="${py(na.y)}" x2="${px(nb.x)}" y2="${py(nb.y)}" stroke="${on ? "#eb695f" : "#5e6372"}" stroke-width="${on ? 3 : 1.5}"/>`;
    })
    .join("");

  const nodeEls = Object.entries(nodes)
    .filter(([id]) => id !== rootId)
    .map(([id, n]) => {
      const on = selSet.has(id);
      return `<circle cx="${px(n.x)}" cy="${py(n.y)}" r="${on ? 5.5 : 3}" fill="${on ? "#ffffff" : "#707687"}"/>`;
    })
    .join("");

  const rootNode = rootId && nodes[rootId];
  const rootEl = rootNode
    ? `<circle cx="${px(rootNode.x)}" cy="${py(rootNode.y)}" r="7.5" fill="#eb695f" stroke="#ffffff" stroke-width="2"/>`
    : "";

  return `<svg xmlns="${SVG_NS}" width="1200" height="630">
  <defs>
    <clipPath id="card"><rect width="1200" height="630" rx="24"/></clipPath>
    <clipPath id="panel"><rect x="34" y="34" width="456" height="562" rx="22"/></clipPath>
  </defs>
  <g clip-path="url(#card)">
    <rect width="1200" height="630" fill="#18191e"/>
    ${facetEls}
    <g clip-path="url(#panel)">
      <rect x="34" y="34" width="456" height="562" rx="22" fill="#e5e7eb"/>
      <text x="58" y="96" font-family="sans-serif" font-weight="700" font-size="${titleFontSize}" fill="#111317">${esc(title)}</text>
      ${textRows}
    </g>
    ${edgeEls}${nodeEls}${rootEl}
  </g>
</svg>`;
}

export async function onRequestGet({ request, params, env, waitUntil }) {
  const url = new URL(request.url);
  const now = Date.now();
  const hardCutoff = now - HARD_TTL_MS;
  const idleCutoff = now - IDLE_TTL_MS;

  const row = env.DB
    ? await env.DB
        .prepare("SELECT * FROM builds WHERE id = ? AND created_at >= ? AND last_visited_at >= ?")
        .bind(params.id, hardCutoff, idleCutoff)
        .first()
    : null;
  if (!row) return Response.redirect(`${url.origin}/`, 302);

  let data;
  try {
    data = JSON.parse(row.code);
  } catch {
    return Response.redirect(`${url.origin}/`, 302);
  }

  const isOg = url.searchParams.get("og") === "1";
  if (!isOg && typeof waitUntil === "function") {
    waitUntil(
      env.DB
        .prepare("UPDATE builds SET last_visited_at = ? WHERE id = ?")
        .bind(now, params.id)
        .run()
    );
  }

  const mode = data.mode === "fc" ? "fc" : "legacy";
  const treeRes = await fetch(`${url.origin}/data/${mode}-tree.json`);
  if (!treeRes.ok) return new Response("Tree load error", { status: 502 });

  const tree = await treeRes.json();
  const nodes = tree?.nodes || {};
  const edges = Array.isArray(tree?.edges) ? tree.edges : [];
  const ids = expandRanges(data.sel);
  const selSet = new Set(ids);

  const FC_ROOTS = {
    "Advanced Protocols": "node_79",
    "Electrical Engineering": "node_58",
    "Intimidation": "node_57",
    "Social Engineering": "node_78",
    "Lock Artist": "node_96",
    ...(tree?.startPerks || {}),
  };

  let rootId = null;
  if (mode === "fc") {
    rootId = FC_ROOTS[data.startPerk] || null;
  } else if (data.startClass) {
    for (const [id, n] of Object.entries(nodes)) {
      if (n.nodeType === "class" && (n.perk === data.startClass || n.perk?.includes(data.startClass))) {
        rootId = id;
        break;
      }
    }
  }

  const counts = new Map();
  const cats = new Map();
  for (const id of ids) {
    const node = nodes[id];
    if (!node?.perk) continue;
    counts.set(node.perk, (counts.get(node.perk) || 0) + 1);
    if (!cats.has(node.perk)) cats.set(node.perk, (node.category || "").toLowerCase());
  }

  const spent = Math.max(0, ids.length - 1);
  const cap = mode === "fc" ? ((tree?.maxPoints || 50) - 1) : (data.legends ? 99 : 74);
  const ptsLabel = data.cares ? `${spent} pts (:3)` : `${spent}/${cap} pts`;
  const baseTitle = row.unlisted ? (data.startPerk || data.startClass || "Build") : row.title;
  const headerTitle = `${baseTitle} (${ptsLabel})`;

  const lines = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 11)
    .map(([perk, n]) => (mode === "fc" && cats.get(perk) === "major" ? `${perk} ${n}` : `${n}x ${perk}`));

  if (mode === "fc" && Array.isArray(data.combat) && data.combat.length > 0) {
    const ctMax = tree?.combatMaxPoints || 8;
    const ctLabel = data.cares
      ? `Combat Training: ${data.combat.length} pts`
      : `Combat Training: ${data.combat.length}/${ctMax} pts`;
    if (lines.length >= 11) lines[10] = ctLabel;
    else lines.push(ctLabel);
  }

  if (isOg) {
    return new Response(buildSvg(headerTitle, lines, nodes, edges, selSet, rootId), {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "public, max-age=86400",
      },
    });
  }

  const target = `${url.origin}/#code=${encodeURIComponent(encodeCode(row.code))}`;
  const svgUrl = `${url.origin}/b/${encodeURIComponent(params.id)}?og=1`;
  const ogImg = `${PNG_PROXY}${encodeURIComponent(svgUrl)}&output=png&w=1200&h=630`;
  const desc = row.unlisted
    ? "A 100% client-side, interactive skill tree planner for the Roblox game Entry Point."
    : `${row.notes ? row.notes + " — " : ""}By ${row.author}`;

  return new Response(
    `<!doctype html><meta charset="utf-8">
<title>EntryPoint Builder</title>
<meta property="og:type" content="website">
<meta property="og:title" content="EntryPoint Builder — ${esc(headerTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#eb695f">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<a href="${esc(target)}">Open build</a>`,
    { headers: { "content-type": "text/html; charset=utf-8" } }
  );
}
