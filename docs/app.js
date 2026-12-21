const viewport = document.getElementById("viewport");
const stage = document.getElementById("stage");
const edgesSvg = document.getElementById("edges");
const nodesEl = document.getElementById("nodes");
const statusEl = document.getElementById("status");
const resetBtn = document.getElementById("reset-view");
const tooltipEl = document.getElementById("tooltip");
const ttName = document.getElementById("tt-name");
const ttDesc = document.getElementById("tt-desc");
const ttAffects = document.getElementById("tt-affects");
const ttWiki = document.getElementById("tt-wiki");
const ttCantTake = document.getElementById("tt-canttake");
const ttNoPerk = document.getElementById("tt-noperk");
const modalEl = document.getElementById("modal");
const modalCard = document.getElementById("modal-card");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const wikiDrawer = document.getElementById("wiki-drawer");
const wikiTitle = document.getElementById("wiki-title");
const wikiScroll = document.getElementById("wiki-scroll");
const pointsReadout = document.getElementById("points-readout");
const bottomHudEl = document.getElementById("bottom-hud");
const filterPop = document.getElementById("filter-pop");
const filterInput = document.getElementById("filter-input");
const filterCatsEl = document.getElementById("filter-cats");
const filterCount = document.getElementById("filter-count");
const cinematicNotice = document.getElementById("cinematic-notice");
const btnCombat = document.getElementById("btn-combat");
const filterCats = new Set();

let inspectedTouchId = null;
let hoveredTargetId = null;
let lastPointerType = "mouse";

let titleTapCount = 0;
let lastTitleTap = 0;

function clearTouchInspect() {
  inspectedTouchId = null;
  hideTooltip();
}

const stageW = () => (state.mode === "fc" ? 2200 : 1200);
const stageH = () => (state.mode === "fc" ? 2200 : 1200);
const minScale = 0.35;
const maxScale = 3.5;

const quadTapMs = 650;
const tapDriftPx = 18;

const AUTOSAVE_KEY = "ep-builder:autosave:v2";
const SHARE_ORIGIN = "https://epshare.epbuilder.workers.dev/";
const UPVOTED_KEY = "ep-builder:upvoted:v1";

let tapCount = 0;
let lastTapAt = 0;
let touchDownOrigin = null;
let touchDragged = false;

const COMMUNITY_TAGS = [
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
];

const legacyMinorTemplates = {
  "Masquerade": (v1) => `+${v1}% disguise effectiveness`,
  "Out of Sight": (v1) => `${v1}% harder to detect`,
  "Fast Hands": (v1, v2) => `+${v1}% lockpicking speed, +${v2}% weapon swap speed`,
  "Intimidation": (v1) => `+${v1}% intimidation range & interrogation speed`,
  "Vital Targets": (v1) => `+${v1}% damage with all weapons`,
  "Overdrill": (v1) => `+${v1}% drilling speed`,
  "Deep Pockets": (v1) => `+${v1}% maximum ammo capacity`,
  "Shock Plating": (v1) => `+${v1}% armor durability`,
  "Battlefield Medicine": (v1) => `+${v1} HP healed from medkits`,
  "Vitality": (v1) => `+${v1}% maximum health`,
  "Quick Swap": (v1) => `+${v1}% weapon reload speed`,
  "Conditioning": (v1) => `+${v1}s sprint time`,
  "Investment Opportunities": (v1) => `+${v1}% EXP earned`,
  "Equipment Specialist": (v1) => `+${v1}% equipment deployment & interaction speed`,
  "Speedhack": (v1) => `+${v1}% hacking speed`,
  "Heavy Weapons Training": (v1) => `+${v1}% heavy weapons damage`,
  "SMG Training": (v1) => `+${v1}% SMG damage`,
  "Shotgun Training": (v1) => `+${v1}% shotgun damage`,
  "Rifle Training": (v1) => `+${v1}% rifle damage`,
  "Pistol Training": (v1) => `+${v1}% pistol damage`,
  "Sniper Training": (v1) => `+${v1}% sniper rifle damage`,
};

const fcMinorTemplates = {
  "Conditioning": (n) => `+${n * 6}% max stamina, +${n * 3}% stamina regen speed`,
  "Applied Force": (n) => `+${n * 5}% drilling, sawing, prying, and door-kicking speed`,
  "Fast Hands": (n) => {
    const base = `+${n * 5}% Lockpick Kit speed, +${n * 3}% reload speed`;
    return n >= 8 ? `${base} (Lockpick Gun unlocked)` : base;
  },
  "Masquerade": (n) => `-${n * 3}% disguised & concealed weapon detection speed`,
  "Discretion": (n) => `-${n * 5}% minor & criminal suspicion detection speed`,
  "Low Profile": (n) => `-${n * 4}% crouch/slide detection speed, +${n * 3}% dodge chance`,
  "Efficient Algorithms": (n) => `+${n * 5}% hack deploy speed`,
  "Critical Insights": (n) => `+${(n * 1.5).toFixed(1)}% crit chance, -${n * 5}% hack network cost (min 5)`,
  "Technical Expert": (n) => `+${n * 5}% Rewire/Skimmer speed, -${n * 5}% Pineapple suspicion, +${n * 10}% Tracker range`,
  "Signal Disruption": (n) => `-${n * 4}% camera detection speed`,
};

const combatTemplates = {
  "Vitality": (n) => `+${n * 20}% max health`,
  "Reinforcement": (n) => `-${n * 10}% bullet damage taken in armor`,
  "Ammo Reserves": (n) => `+${n * 25}% reserve ammo`,
  "Vital Targets": (n) => `+${n * 15}% bullet damage to human units`,
  "Ordnance Supply": (n) => `+${n} explosive capacity, -${n * 20}% explosive cost`,
};

const startingClasses = ["Thief", "Hacker", "Mercenary", "Engineer"];

const defaultFcStartPerks = {
  "Advanced Protocols": "node_79",
  "Electrical Engineering": "node_58",
  "Intimidation": "node_57",
  "Social Engineering": "node_78",
  "Lock Artist": "node_96",
};

const classMap = {
  "Thief+Engineer": "Breacher",
  "Mercenary+Engineer": "Juggernaut",
  "Thief+Hacker": "Infiltrator",
  "Mercenary+Hacker": "Specialist",
  "Mercenary+Thief": "Commando",
  "Hacker+Engineer": "Technician",
};

const color = {
  unlocked: "rgb(255, 255, 255)",
  available: "rgb(175, 175, 202)",
  locked: "rgb(74, 74, 74)",
  filterMatch: "rgb(16, 106, 191)",
  filterDim: "rgb(163, 162, 165)",
  edgeActive: "rgb(135, 135, 135)",
  edgeInactive: "rgb(92, 73, 97)",
};

const legacyPickerLayout = [
  { name: "Engineer", icon: "Demolitions Expert", x: 50, y: 20, dir: "top" },
  { name: "Mercenary", icon: "Combat Mastery", x: 24, y: 50, dir: "left" },
  { name: "Hacker", icon: "Prodigy", x: 76, y: 50, dir: "right" },
  { name: "Thief", icon: "Art of the Steal", x: 50, y: 80, dir: "bottom" },
];

const fcPickerLayout = [
  { name: "Intimidation", icon: "Intimidation", x: 24, y: 18, dir: "bottom" },
  { name: "Electrical Engineering", icon: "Electrical Engineering", x: 76, y: 18, dir: "bottom" },
  { name: "Social Engineering", icon: "Social Engineering", x: 16, y: 58, dir: "bottom" },
  { name: "Advanced Protocols", icon: "Advanced Protocols", x: 84, y: 58, dir: "bottom" },
  { name: "Lock Artist", icon: "Lock Artist", x: 50, y: 86, dir: "bottom" },
];

const cache = { legacy: null, fc: null };
const isWeaponMastery = (node) =>
  Boolean(node && (node.category === "mastery" || node.category === "weapon"));
const masteryOrder = [];

const state = {
  mode: "legacy",
  nodes: {},
  edges: [],
  perks: {},
  adj: {},
  fcMaxPoints: 50,
  combatMaxPoints: 8,
  fcStartPerks: { ...defaultFcStartPerks },
  startClass: "",
  startPerk: "",
  rootId: null,
  legends: false,
  cares: false,
  selected: new Set(),
  combatSelected: new Set(),
  cam: { x: 0, y: 0, scale: 1 },
};

const nodeButtons = new Map();
const edgeLines = [];

const iconUrl = (perkName, targetMode = state.mode) =>
  `./assets/icons/${targetMode}/${encodeURIComponent(perkName)}.png`;

const maxPoints = () =>
  state.mode === "fc" ? state.fcMaxPoints : state.legends ? 99 : 74;

const getUpvotedSet = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(UPVOTED_KEY) || "[]"));
  } catch {
    return new Set();
  }
};
const saveUpvotedSet = (set) => {
  try {
    localStorage.setItem(UPVOTED_KEY, JSON.stringify([...set]));
  } catch {}
};

function encodeShareCode(jsonStr) {
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeShareCode(token) {
  let b64 = decodeURIComponent(token.trim()).replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function loadShareHash() {
  if (!location.hash.startsWith("#code=")) return false;
  try {
    await importBuild(decodeShareCode(location.hash.slice(6)));
    return Boolean(state.rootId);
  } catch {
    return false;
  }
}

function applyCamera() {
  stage.style.transform = `translate(${state.cam.x}px, ${state.cam.y}px) scale(${state.cam.scale})`;
}

function fitCamera() {
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const w = stageW();
  const h = stageH();
  const scale = Math.min(vw / w, vh / h) * 0.94;
  state.cam.scale = Math.max(minScale, Math.min(maxScale, scale));
  state.cam.x = (vw - w * state.cam.scale) / 2;
  state.cam.y = (vh - h * state.cam.scale) / 2;
  applyCamera();
}

function zoomAt(clientX, clientY, factor) {
  const rect = viewport.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const nextScale = Math.max(minScale, Math.min(maxScale, state.cam.scale * factor));
  const ratio = nextScale / state.cam.scale;
  state.cam.x = px - (px - state.cam.x) * ratio;
  state.cam.y = py - (py - state.cam.y) * ratio;
  state.cam.scale = nextScale;
  applyCamera();
}

function innerClassName(node) {
  const entry = state.perks?.class?.[node.perk];
  return entry?.inner || node.perk;
}

function findRootByInner(inner) {
  for (const [id, node] of Object.entries(state.nodes)) {
    if (node.nodeType === "class" && innerClassName(node) === inner) return id;
  }
  return null;
}

function getPerkInfo(node) {
  if (!node || !node.perk) return null;
  const cat = (node.category || "").toLowerCase();
  return (
    state.perks?.[cat]?.[node.perk] ||
    state.perks?.[node.category]?.[node.perk] ||
    state.perks?.minor?.[node.perk] ||
    state.perks?.major?.[node.perk] ||
    null
  );
}

function getBuildStats() {
  let points = 0;
  let weapons = 0;
  let hasCombatMastery = false;
  const classes = [];

  for (const id of state.selected) {
    const node = state.nodes[id];
    if (!node) continue;
    points += 1;
    if (state.mode === "legacy") {
      if (isWeaponMastery(node)) weapons += 1;
      if (node.perk === "Combat Mastery") hasCombatMastery = true;
      if (node.nodeType === "class") classes.push(innerClassName(node));
    }
  }

  let classTitle =
    state.mode === "fc"
      ? state.startPerk || "Pick a starting perk"
      : "Click a starting class";

  if (state.mode === "legacy") {
    if (classes.length === 1) classTitle = classes[0];
    else if (classes.length >= 2) {
      const [a, b] = classes;
      classTitle = classMap[`${a}+${b}`] || classMap[`${b}+${a}`] || `${a} / ${b}`;
    }
  }

  return {
    points,
    weapons,
    maxWeapons: hasCombatMastery ? 2 : 1,
    classCount: classes.length,
    classTitle,
  };
}

function positionTooltip(clientX, clientY) {
  const pad = 12;
  const rect = tooltipEl.getBoundingClientRect();
  let left = clientX + 14;
  let top = clientY + 14;
  if (left + rect.width + pad > window.innerWidth) left = clientX - rect.width - 14;
  if (top + rect.height + pad > window.innerHeight) top = clientY - rect.height - 14;
  tooltipEl.style.left = `${Math.max(pad, left)}px`;
  tooltipEl.style.top = `${Math.max(pad, top)}px`;
}

function showTooltip(id, clientX, clientY) {
  const node = state.nodes[id];
  const info = getPerkInfo(node);
  if (!info) {
    tooltipEl.hidden = true;
    return;
  }

  hoveredTargetId = id;
  const stats = getBuildStats();
  const isSel = state.selected.has(id);
  const isClass = state.mode === "legacy" && node.nodeType === "class";

  ttName.textContent = node.perk;
  if (Array.isArray(info.desc)) {
    ttDesc.textContent = info.desc.join("\n");
  } else {
    ttDesc.textContent = info.desc || info.description || "";
  }

 if (Array.isArray(info.affects) && info.affects.length) {
    ttAffects.textContent = `Affects: ${info.affects.join(", ")}`;
  } else if (Array.isArray(info.rankBonuses)) {
    ttAffects.textContent = info.rankBonuses
      .map((text, idx) => `Rank ${idx + 1}: ${text}`)
      .join("\n");
  } else if (info.rankBonuses) {
    const ranks = Object.keys(info.rankBonuses).sort((a, b) => Number(a) - Number(b));
    ttAffects.textContent = ranks
      .map((r) => `Rank ${r}: ${info.rankBonuses[r]}`)
      .join("\n");
  } else {
    ttAffects.textContent = "";
  }

  ttWiki.textContent = info.wiki
    ? lastPointerType === "touch"
      ? "Tap here for detailed wiki info."
      : "Press T to view detailed information about this perk."
    : "";

  ttCantTake.textContent =
    !state.cares && !isSel && isClass && stats.classCount >= 2
      ? `${stats.classTitle}s cannot take this perk.`
      : "";
  ttNoPerk.textContent =
    !state.cares && !isSel && state.rootId && stats.points >= maxPoints()
      ? `You have hit the perk points cap (${maxPoints()})`
      : "";

  tooltipEl.hidden = false;
  positionTooltip(clientX, clientY);
}

function hideTooltip() {
  hoveredTargetId = null;
  tooltipEl.hidden = true;
}

function findShortestPath(targetId) {
  if (!state.rootId) return null;
  const queue = [...state.selected];
  const visited = new Set(state.selected);
  const parent = new Map();

  for (let head = 0; head < queue.length; head++) {
    const curr = queue[head];
    if (curr === targetId) {
      const path = [];
      let step = targetId;
      while (step && !state.selected.has(step)) {
        path.unshift(step);
        step = parent.get(step);
      }
      return path;
    }
    for (const nxt of state.adj[curr] || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        parent.set(nxt, curr);
        queue.push(nxt);
      }
    }
  }
  return null;
}

function canRemoveNode(removeId) {
  if (!state.rootId || removeId === state.rootId) return false;
  const remaining = state.selected.size - 1;
  const visited = new Set([state.rootId]);
  const queue = [state.rootId];
  let reached = 1;

  for (let head = 0; head < queue.length; head++) {
    const curr = queue[head];
    for (const nxt of state.adj[curr] || []) {
      if (nxt !== removeId && state.selected.has(nxt) && !visited.has(nxt)) {
        visited.add(nxt);
        reached += 1;
        queue.push(nxt);
      }
    }
  }
  return reached === remaining;
}

function countCombatBelowRank(selectedSet, targetRank) {
  let count = 0;
  const combatMap = state.perks?.combat || {};
  for (const id of selectedSet) {
    const entry = combatMap[id];
    if (entry && entry.rank < targetRank) count += 1;
  }
  return count;
}

function cascadePruneCombat(selectedSet) {
  if (state.cares) return;
  const combatMap = state.perks?.combat || {};
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...selectedSet]) {
      const entry = combatMap[id];
      const req = entry ? (entry.rank - 1) * 2 : 0;
      if (!entry || countCombatBelowRank(selectedSet, entry.rank) < req) {
        selectedSet.delete(id);
        changed = true;
      }
    }
  }
}

function compressRanges(selectedSet) {
  const nums = [];
  for (const id of selectedSet) {
    const m = /^node_(\d+)$/.exec(id);
    if (m) nums.push(Number(m[1]));
  }
  nums.sort((a, b) => a - b);

  const ranges = [];
  for (let i = 0; i < nums.length; i++) {
    const start = nums[i];
    let end = start;
    while (i + 1 < nums.length && nums[i + 1] === end + 1) {
      i += 1;
      end = nums[i];
    }
    ranges.push(start === end ? [start] : [start, end]);
  }
  return ranges;
}

function expandRanges(sel = []) {
  const out = new Set();
  for (const item of sel) {
    if (Array.isArray(item)) {
      const a = Number(item[0]);
      const b = item.length > 1 ? Number(item[1]) : a;
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        for (let n = Math.min(a, b); n <= Math.max(a, b); n++) out.add(`node_${n}`);
      }
    } else if (typeof item === "number") {
      out.add(`node_${item}`);
    }
  }
  return out;
}

function exportBuild() {
  if (state.mode === "fc") {
    return JSON.stringify({
      ver: 1,
      mode: "fc",
      startPerk: state.startPerk,
      cares: state.cares,
      sel: compressRanges(state.selected),
      combat: [...state.combatSelected].sort(),
    });
  }
  return JSON.stringify({
    ver: 1,
    mode: "legacy",
    startClass: state.startClass,
    legends: state.legends,
    cares: state.cares,
    sel: compressRanges(state.selected),
  });
}

async function importBuild(raw) {
  let trimmed = raw.trim();
  if (!trimmed.startsWith("{")) {
    const codeMatch = trimmed.match(/[?&]code=([A-Za-z0-9\-_=]+)/);
    trimmed = decodeShareCode(codeMatch ? codeMatch[1] : trimmed);
  }
  const data = JSON.parse(trimmed);
  const targetMode = data.mode === "fc" ? "fc" : "legacy";
  if (state.mode !== targetMode) {
    await switchMode(targetMode, true);
  }

  const cares = Boolean(data.cares);

  if (targetMode === "fc") {
    const rootId = state.fcStartPerks[data.startPerk];
    if (!rootId || !state.nodes[rootId]) {
      throw new Error(`Unknown startPerk: ${data.startPerk}`);
    }

    const nextSelected = new Set([rootId]);
    for (const id of expandRanges(data.sel)) {
      if (state.nodes[id]) nextSelected.add(id);
    }

    if (!cares) {
      const spent = nextSelected.size - 1;
      if (spent > state.fcMaxPoints - 1) {
        throw new Error(`Build exceeds cap (${spent}/${state.fcMaxPoints - 1} pts)`);
      }
      const visited = new Set([rootId]);
      const queue = [rootId];
      for (let head = 0; head < queue.length; head++) {
        const curr = queue[head];
        for (const nxt of state.adj[curr] || []) {
          if (nextSelected.has(nxt) && !visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
      const orphans = nextSelected.size - visited.size;
      if (orphans > 0) throw new Error(`${orphans} disconnected (orphan) node(s)`);
    }

    const nextCombat = new Set();
    const combatMap = state.perks?.combat || {};
    for (const id of data.combat || []) {
      if (combatMap[id]) nextCombat.add(id);
    }

    if (!cares) {
      if (nextCombat.size > state.combatMaxPoints) {
        throw new Error(`Combat Training exceeds cap (${nextCombat.size}/${state.combatMaxPoints})`);
      }
      for (const id of nextCombat) {
        const entry = combatMap[id];
        for (const conflictId of entry.excludes || []) {
          if (nextCombat.has(conflictId)) {
            throw new Error(`Conflicting trainings: ${entry.name} & ${combatMap[conflictId].name}`);
          }
        }
        const req = (entry.rank - 1) * 2;
        if (countCombatBelowRank(nextCombat, entry.rank) < req) {
          throw new Error(`${entry.name} requires ${req} picks in lower ranks`);
        }
      }
    }

    state.cares = cares;
    state.startPerk = data.startPerk;
    state.rootId = rootId;
    state.selected = nextSelected;
    state.combatSelected = nextCombat;
    refreshVisuals();
    return;
  }

  const rootId = findRootByInner(data.startClass);
  if (!rootId) throw new Error(`Unknown startClass: ${data.startClass}`);

  const nextSelected = new Set([rootId]);
  for (const id of expandRanges(data.sel)) {
    if (state.nodes[id]) nextSelected.add(id);
  }

  const legends = Boolean(data.legends);

  if (!cares) {
    const spent = nextSelected.size;
    const cap = legends ? 100 : 75;
    if (spent > cap) throw new Error(`Build exceeds cap (${spent}/${cap} pts)`);

    const visited = new Set([rootId]);
    const queue = [rootId];
    let classes = 0;
    let weapons = 0;
    let hasMercenary = false;

    for (let head = 0; head < queue.length; head++) {
      const curr = queue[head];
      const node = state.nodes[curr];
      if (node) {
        if (node.nodeType === "class") {
          classes += 1;
          if (innerClassName(node) === "Mercenary") hasMercenary = true;
        }
        if (isWeaponMastery(node)) weapons += 1;
      }
      for (const nxt of state.adj[curr] || []) {
        if (nextSelected.has(nxt) && !visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    const orphans = nextSelected.size - visited.size;
    if (orphans > 0) throw new Error(`${orphans} disconnected (orphan) node(s)`);
    if (classes > 2) throw new Error("Cannot have more than 2 base classes");
    if (weapons > (hasMercenary ? 2 : 1)) throw new Error("Weapon Mastery limit exceeded");
  }

  state.legends = legends;
  state.cares = cares;
  state.startClass = data.startClass;
  state.rootId = rootId;
  state.selected = nextSelected;
  refreshVisuals();
}

function refreshVisuals(note = "") {
  const available = new Set();
  for (const id of state.selected) {
    for (const nxt of state.adj[id] || []) {
      if (!state.selected.has(nxt)) available.add(nxt);
    }
  }

  const fcRoots = new Set(Object.values(state.fcStartPerks));

  for (const [id, btn] of nodeButtons) {
    const node = state.nodes[id];
    const isSel = state.selected.has(id);
    const isAvail =
      available.has(id) ||
      (!state.rootId &&
        ((state.mode === "legacy" && node.nodeType === "class") ||
          (state.mode === "fc" && fcRoots.has(id))));

    btn.style.outline = "none";
    btn.style.filter = "none";
    btn.style.background = "#1c1d21";

    const img = btn.querySelector("img");
    if (!img) continue;

    const match = nodeMatchesFilter(node);
    if (match === true) {
      btn.style.boxShadow = `0 0 0 3px ${color.filterMatch}`;
      img.style.filter = "none";
    } else if (match === false) {
      btn.style.boxShadow = "none";
      img.style.filter = "grayscale(1) brightness(0.24)";
    } else {
      btn.style.boxShadow = "none";
      img.style.filter = isSel
        ? "none"
        : isAvail
        ? "grayscale(1) brightness(0.62)"
        : "grayscale(1) brightness(0.36)";
    }
  }

  for (const edge of edgeLines) {
    const lineEl = edge.el || edge.line;
    if (!lineEl) continue;
    const active = state.selected.has(edge.a) && state.selected.has(edge.b);
    lineEl.style.stroke = active ? color.edgeActive : color.edgeInactive;
    lineEl.style.strokeWidth = active ? "3.2" : "2.2";
  }

  const stats = getBuildStats();
  const ptsText = state.cares
    ? `${stats.points} pts (:3)`
    : `${stats.points}/${maxPoints()} pts`;
  if (statusEl) {
    statusEl.textContent = note
      ? `${stats.classTitle} | ${ptsText} - ${note}`
      : `${stats.classTitle} | ${ptsText}`;
  }

  if (pointsReadout) {
    pointsReadout.textContent = state.cares
      ? ":3 mode active, no perk point limit"
      : stats.points >= maxPoints()
      ? "No perk points left"
      : `${maxPoints() - stats.points} perk points left`;
  }

  if (filterCount) {
    let active = false;
    let hits = 0;
    for (const node of Object.values(state.nodes)) {
      const m = nodeMatchesFilter(node);
      if (m !== null) {
        active = true;
        if (m) hits += 1;
      }
    }
    filterCount.textContent = active ? `${hits} match${hits === 1 ? "" : "es"}` : "";
  }
  saveAutosave();
}

function respecBuild() {
  state.selected = state.rootId ? new Set([state.rootId]) : new Set();
  if (state.mode === "fc") state.combatSelected.clear();
  refreshVisuals();
  clearTouchInspect();
}

function setStartingClass(inner) {
  const rootId = findRootByInner(inner);
  if (!rootId) {
    refreshVisuals(`Unknown class: ${inner}`);
    clearTouchInspect();
    return;
  }
  state.rootId = rootId;
  state.startClass = inner;
  state.selected = new Set([rootId]);
  masteryOrder.length = 0;
  refreshVisuals();
  clearTouchInspect();
}

function setStartingPerk(perkName) {
  const rootId = state.fcStartPerks[perkName];
  if (!rootId || !state.nodes[rootId]) {
    refreshVisuals(`Unknown perk: ${perkName}`);
    clearTouchInspect();
    return;
  }
  state.rootId = rootId;
  state.startPerk = perkName;
  state.selected = new Set([rootId]);
  refreshVisuals();
  clearTouchInspect();
}

function setModalHeader(title, subText = "", isLightSub = false) {
  modalTitle.textContent = title;
  const oldSub = modalTitle.parentElement.querySelector(".studio-sub, .studio-sub-light");
  if (oldSub) oldSub.remove();
  if (subText) {
    const sub = document.createElement("div");
    sub.className = isLightSub ? "studio-sub-light" : "studio-sub";
    sub.textContent = subText;
    modalTitle.parentElement.appendChild(sub);
  }
}

function openStartModal() {
  modalCard.classList.remove("wide-card");
  const isFc = state.mode === "fc";
  setModalHeader(
    isFc ? "Starting Specialization" : "Starting Class",
    isFc
      ? "Hey if EntryPoint Freelancer's Cut does it I can do it too"
      : "Hey if EntryPoint does it I can do it too"
  );
  modalBody.innerHTML = "";

  const arena = document.createElement("div");
  arena.className = isFc ? "start-arena mode-fc" : "start-arena";

  const layout = isFc ? fcPickerLayout : legacyPickerLayout;
  for (const item of layout) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `start-node-btn dir-${item.dir}`;
    btn.style.left = `${item.x}%`;
    btn.style.top = `${item.y}%`;

    const isCurrent = isFc ? state.startPerk === item.name : state.startClass === item.name;
    if (isCurrent) btn.classList.add("active");

    const circle = document.createElement("div");
    circle.className = "start-node-circle";
    const img = document.createElement("img");
    img.src = iconUrl(item.icon, state.mode);
    img.alt = item.name;
    circle.appendChild(img);

    const lbl = document.createElement("span");
    lbl.className = "start-node-label";
    lbl.textContent = item.name;

    btn.append(circle, lbl);
    btn.addEventListener("click", () => {
      if (isFc) {
        if (state.startPerk !== item.name || !state.rootId) setStartingPerk(item.name);
      } else {
        if (state.startClass !== item.name || !state.rootId) setStartingClass(item.name);
      }
      modalEl.hidden = true;
    });

    arena.appendChild(btn);
  }

  modalBody.appendChild(arena);
  modalEl.hidden = false;
}

function openCombatModal() {
  if (state.mode !== "fc") return;
  modalCard.classList.add("wide-card");
  setModalHeader("Combat Training");
  modalBody.innerHTML = "";

  const combatMap = state.perks?.combat || {};
  const ptsLbl = document.createElement("div");
  ptsLbl.className = "ct-pts-sub";

  const rowsWrap = document.createElement("div");
  rowsWrap.className = "ct-rows";

  const respecCtBtn = document.createElement("button");
  respecCtBtn.type = "button";
  respecCtBtn.className = "rbxl-btn";
  respecCtBtn.style.minWidth = "180px";
  respecCtBtn.textContent = "Respec";

  const slotButtons = new Map();

  const showCombatTooltip = (id, entry, clientX, clientY) => {
    hoveredTargetId = id;
    const req = (entry.rank - 1) * 2;
    const meetsGate =
      state.cares || countCombatBelowRank(state.combatSelected, entry.rank) >= req;
    ttName.textContent = entry.name;
    ttDesc.textContent = entry.description || "";
    ttAffects.textContent = "";
    ttWiki.textContent = entry.wiki
      ? lastPointerType === "touch"
        ? "Tap here for detailed wiki info."
        : "Press T to view detailed information about this perk."
      : "";
    ttCantTake.textContent = !meetsGate
      ? `Requires ${req} picks in lower ranks.`
      : "";
    ttNoPerk.textContent = "";
    tooltipEl.hidden = false;
    positionTooltip(clientX, clientY);
  };

  const updateCombatModalUI = () => {
    const used = state.combatSelected.size;
    ptsLbl.textContent = state.cares
      ? `${used} combat pts (:3)`
      : used >= state.combatMaxPoints
      ? "No combat points left"
      : `${state.combatMaxPoints - used} combat points left`;

    for (const [id, btn] of slotButtons) {
      const entry = combatMap[id];
      const req = (entry.rank - 1) * 2;
      const meetsGate =
        state.cares || countCombatBelowRank(state.combatSelected, entry.rank) >= req;
      btn.classList.remove("selected", "available", "locked");
      if (state.combatSelected.has(id)) btn.classList.add("selected");
      else if (meetsGate) btn.classList.add("available");
      else btn.classList.add("locked");
    }
    saveAutosave();
  };

  for (let rank = 4; rank >= 1; rank--) {
    const items = Object.entries(combatMap)
      .filter(([, e]) => e.rank === rank)
      .sort((a, b) => (a[1].col || 0) - (b[1].col || 0));

    const row = document.createElement("div");
    row.className = "ct-row";

    const badge = document.createElement("div");
    badge.className = "ct-rank-badge";
    badge.textContent = `Rank ${rank}`;
    row.appendChild(badge);

    items.forEach(([id, entry], idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ct-slot";

      const img = document.createElement("img");
      img.src = iconUrl(entry.name, "fc");
      img.alt = entry.name;
      btn.appendChild(img);

      btn.addEventListener("pointerdown", (e) => {
        lastPointerType = e.pointerType || "mouse";
      });
      btn.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") showCombatTooltip(id, entry, e.clientX, e.clientY);
      });
      btn.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && !tooltipEl.hidden) positionTooltip(e.clientX, e.clientY);
      });
      btn.addEventListener("pointerleave", hideTooltip);

      btn.addEventListener("click", () => {
        if (lastPointerType === "touch") {
          if (inspectedTouchId !== id) {
            inspectedTouchId = id;
            const rect = btn.getBoundingClientRect();
            showCombatTooltip(id, entry, rect.left + rect.width / 2, rect.top);
            return;
          }
          clearTouchInspect();
        }

        if (state.combatSelected.has(id)) {
          state.combatSelected.delete(id);
          cascadePruneCombat(state.combatSelected);
        } else {
          const req = (entry.rank - 1) * 2;
          if (!state.cares && countCombatBelowRank(state.combatSelected, entry.rank) < req) {
            return;
          }
          if (!state.cares) {
            for (const conflictId of entry.excludes || []) {
              state.combatSelected.delete(conflictId);
            }
          }
          if (!state.cares && state.combatSelected.size >= state.combatMaxPoints) {
            ttNoPerk.textContent = `Combat Training cap reached (${state.combatMaxPoints})`;
            return;
          }
          state.combatSelected.add(id);
          cascadePruneCombat(state.combatSelected);
        }
        updateCombatModalUI();
      });

      row.appendChild(btn);
      slotButtons.set(id, btn);

      const next = items[idx + 1];
      if (next && (entry.excludes || []).includes(next[0])) {
        const xMark = document.createElement("span");
        xMark.className = "ct-x";
        xMark.textContent = "X";
        row.appendChild(xMark);
      }
    });

    rowsWrap.appendChild(row);
  }

  respecCtBtn.addEventListener("click", () => {
    state.combatSelected.clear();
    clearTouchInspect();
    updateCombatModalUI();
  });

  updateCombatModalUI();
  modalBody.append(ptsLbl, rowsWrap, respecCtBtn);
  modalEl.hidden = false;
}

function openCommunityModal(defaultTab = "browse") {
  modalCard.classList.add("wide-card");
  setModalHeader("Community Builds");
  modalBody.innerHTML = "";

  const bannerBox = document.createElement("div");
  bannerBox.className = "settings-hint-box";
  bannerBox.style.marginTop = "0";
  bannerBox.style.minHeight = "auto";
  bannerBox.hidden = true;

  let adminCfg = { publishLocked: false, lockReason: "", bannerMsg: "" };

  const tabs = document.createElement("div");
  tabs.className = "comm-tabs";

  const browseTab = document.createElement("button");
  browseTab.type = "button";
  browseTab.className = "rbxl-btn";
  browseTab.textContent = "Browse";

  const publishTab = document.createElement("button");
  publishTab.type = "button";
  publishTab.className = "rbxl-btn";
  publishTab.textContent = "Publish Current";

  tabs.append(browseTab, publishTab);

  const viewWrap = document.createElement("div");
  viewWrap.style.width = "100%";
  viewWrap.style.flex = "1";
  viewWrap.style.display = "flex";
  viewWrap.style.flexDirection = "column";
  viewWrap.style.gap = "8px";

  const renderBrowse = () => {
    browseTab.classList.add("active");
    publishTab.classList.remove("active");
    viewWrap.innerHTML = "";

    let filterMode = "all";
    const filterTags = new Set();
    let filterSort = "top";

    const filters = document.createElement("div");
    filters.className = "comm-filters";

    const topRow = document.createElement("div");
    topRow.className = "comm-row";

    for (const [mKey, mLabel] of [["all", "All"], ["legacy", "Legacy"], ["fc", "Freelancer's Cut"]]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `comm-pill mode-pill${filterMode === mKey ? " active" : ""}`;
      btn.textContent = mLabel;
      btn.addEventListener("click", () => {
        filterMode = mKey;
        for (const b of topRow.querySelectorAll(".mode-pill")) b.classList.remove("active");
        btn.classList.add("active");
        loadBuilds();
      });
      topRow.appendChild(btn);
    }

    const sortBtn = document.createElement("button");
    sortBtn.type = "button";
    sortBtn.className = "comm-pill";
    sortBtn.textContent = "Sort: Top";
    sortBtn.addEventListener("click", () => {
      filterSort = filterSort === "top" ? "new" : "top";
      sortBtn.textContent = filterSort === "top" ? "Sort: Top" : "Sort: Newest";
      loadBuilds();
    });
    topRow.appendChild(sortBtn);

    const tagRow = document.createElement("div");
    tagRow.className = "comm-row";
    for (const tag of COMMUNITY_TAGS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "comm-pill";
      btn.textContent = tag;
      btn.addEventListener("click", () => {
        if (filterTags.has(tag)) filterTags.delete(tag);
        else filterTags.add(tag);
        btn.classList.toggle("active", filterTags.has(tag));
        loadBuilds();
      });
      tagRow.appendChild(btn);
    }

    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "comm-search";
    searchInput.placeholder = "Search title, author, class, or perk...";
    let searchTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadBuilds, 250);
    });

    filters.append(topRow, tagRow, searchInput);

    const listEl = document.createElement("div");
    listEl.className = "comm-list";
    const loadBuilds = async () => {
      listEl.innerHTML = `<div class="studio-sub">Loading builds...</div>`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);

      try {
        const params = new URLSearchParams({ sort: filterSort });
        if (filterMode !== "all") params.set("mode", filterMode);
        if (filterTags.size > 0) params.set("tags", [...filterTags].join(","));
        if (searchInput.value.trim()) params.set("q", searchInput.value.trim());

        const res = await fetch(`./api/builds?${params.toString()}`, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const { builds } = await res.json();
        if (!Array.isArray(builds)) throw new Error("Malformed response");

        listEl.innerHTML = "";
        if (builds.length === 0) {
          listEl.innerHTML = `<div class="studio-sub">No builds match those filters yet.</div>`;
          return;
        }

        const upvoted = getUpvotedSet();
        for (const b of builds) {
          const card = document.createElement("div");
          card.className = "comm-card";

          const top = document.createElement("div");
          top.className = "comm-card-top";

          const titleWrap = document.createElement("div");
          const titleEl = document.createElement("div");
          titleEl.className = "comm-card-title";
          titleEl.textContent = b.title;

          const metaEl = document.createElement("div");
          metaEl.className = "comm-card-meta";
          const modeLabel = b.mode === "fc" ? "Freelancer's Cut" : "Legacy";
          metaEl.textContent = `${modeLabel} • ${b.starter} • by ${b.author}`;
          titleWrap.append(titleEl, metaEl);

          const voteBtn = document.createElement("button");
          voteBtn.type = "button";
          voteBtn.className = "comm-pill";
          const syncVoteText = (count) => {
            voteBtn.textContent = `▲ ${count}`;
            voteBtn.classList.toggle("active", upvoted.has(b.id));
          };
          syncVoteText(b.upvotes);

          voteBtn.addEventListener("click", async () => {
            const wasVoted = upvoted.has(b.id);
            if (wasVoted) upvoted.delete(b.id);
            else upvoted.add(b.id);
            saveUpvotedSet(upvoted);
            b.upvotes = Math.max(0, b.upvotes + (wasVoted ? -1 : 1));
            syncVoteText(b.upvotes);

            try {
              const r = await fetch("./api/upvote", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ id: b.id, undo: wasVoted }),
              });
              if (r.ok) {
                const out = await r.json();
                b.upvotes = out.upvotes;
                syncVoteText(b.upvotes);
              }
            } catch {}
          });

          top.append(titleWrap, voteBtn);
          card.appendChild(top);

          let notesEl = null;
          if (b.notes) {
            notesEl = document.createElement("div");
            notesEl.className = "comm-card-notes";
            notesEl.textContent = b.notes;
            card.appendChild(notesEl);
          }

          if (Array.isArray(b.tags) && b.tags.length > 0) {
            const tagsWrap = document.createElement("div");
            tagsWrap.className = "comm-card-tags";
            for (const t of b.tags) {
              const span = document.createElement("span");
              span.className = "comm-tag";
              span.textContent = t;
              tagsWrap.appendChild(span);
            }
            card.appendChild(tagsWrap);
          }

          const actions = document.createElement("div");
          actions.className = "comm-card-actions";

          const loadBtn = document.createElement("button");
          loadBtn.type = "button";
          loadBtn.className = "rbxl-btn";
          loadBtn.textContent = "Load Build";
          loadBtn.addEventListener("click", async () => {
            try {
              await importBuild(b.code);
              modalEl.hidden = true;
            } catch (err) {
              if (!notesEl) {
                notesEl = document.createElement("div");
                notesEl.className = "comm-card-notes";
                card.appendChild(notesEl);
              }
              notesEl.textContent = `Load error: ${err.message}`;
            }
          });

          const copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "rbxl-btn";
          copyBtn.textContent = "Copy Link";
          copyBtn.addEventListener("click", async () => {
            const shortUrl = `${location.origin}/b/${b.id}`;
            try {
              await navigator.clipboard.writeText(shortUrl);
              copyBtn.textContent = "Copied!";
              setTimeout(() => { copyBtn.textContent = "Copy Link"; }, 1800);
            } catch {}
          });

          actions.append(loadBtn, copyBtn);

          if (b.canDelete) {
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "rbxl-btn rbxl-btn-danger";
            delBtn.textContent = "Delete";
            let armed = false;

            delBtn.addEventListener("click", async () => {
              if (!armed) {
                armed = true;
                delBtn.textContent = "Confirm?";
                setTimeout(() => {
                  if (armed) {
                    armed = false;
                    delBtn.textContent = "Delete";
                  }
                }, 2500);
                return;
              }
              delBtn.disabled = true;
              delBtn.textContent = "Deleting...";
              try {
                const r = await fetch(`./api/builds?id=${encodeURIComponent(b.id)}`, {
                  method: "DELETE",
                });
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                card.remove();
              } catch {
                armed = false;
                delBtn.disabled = false;
                delBtn.textContent = "Delete";
              }
            });

            actions.appendChild(delBtn);
          }

          card.appendChild(actions);
          listEl.appendChild(card);
        }
      } catch {
        clearTimeout(timer);
        listEl.innerHTML = `<div class="studio-sub-light">Community Builds aren't available right now, this might be due to maintenance or Cloudflare issues, for now resort to alternative methods to share builds.</div>`;
      }
    };

    viewWrap.append(filters, listEl);
    loadBuilds();
  };
  const getSavedBypassKey = () =>
    (sessionStorage.getItem("ep-builder:admin-key") || localStorage.getItem("ep-builder:bypass-key") || "").trim();

  const renderPublish = () => {
    publishTab.classList.add("active");
    browseTab.classList.remove("active");
    viewWrap.innerHTML = "";

    const activeBypassKey = getSavedBypassKey();

    if (adminCfg.publishLocked && !activeBypassKey) {
      const lockWrap = document.createElement("div");
      lockWrap.className = "comm-form";

      const lockNotice = document.createElement("div");
      lockNotice.className = "studio-sub-light";
      lockNotice.textContent =
        adminCfg.lockReason || "Community build publishing is currently locked, this might be due to maintenance, for now resort to alternative methods to share builds.";

      const keyRow = document.createElement("div");
      keyRow.className = "comm-row";

      const keyIn = document.createElement("input");
      keyIn.type = "password";
      keyIn.className = "comm-search";
      keyIn.style.flex = "1";
      keyIn.placeholder = "Bypass key";

      const unlockBtn = document.createElement("button");
      unlockBtn.type = "button";
      unlockBtn.className = "rbxl-btn";
      unlockBtn.textContent = "Unlock";

      const keyMsg = document.createElement("div");
      keyMsg.id = "modal-msg";

      const tryUnlock = async () => {
        const candidate = keyIn.value.trim();
        if (!candidate) return;
        unlockBtn.disabled = true;
        keyMsg.textContent = "Checking key...";
        try {
          const r = await fetch("./api/admin?whoami=1", {
            headers: { "x-admin-key": candidate },
          });
          if (!r.ok) {
            unlockBtn.disabled = false;
            keyMsg.textContent = "Invalid key.";
            return;
          }
          localStorage.setItem("ep-builder:bypass-key", candidate);
          renderPublish();
        } catch {
          unlockBtn.disabled = false;
          keyMsg.textContent = "Unable to verify key right now.";
        }
      };

      unlockBtn.addEventListener("click", tryUnlock);
      keyIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") tryUnlock();
      });

      keyRow.append(keyIn, unlockBtn);
      lockWrap.append(lockNotice, keyRow, keyMsg);
      viewWrap.appendChild(lockWrap);
      return;
    }

    if (!state.rootId) {
      viewWrap.innerHTML = `<div class="studio-sub-light">You think you are so clever publishing a build without anything huh</div>`;
      return;
    }

    const form = document.createElement("div");
    form.className = "comm-form";

    const titleIn = document.createElement("input");
    titleIn.type = "text";
    titleIn.maxLength = 48;
    titleIn.placeholder = "Build Title (e.g. Legend Stealth Infiltrator)";

    const authorIn = document.createElement("input");
    authorIn.type = "text";
    authorIn.maxLength = 24;
    authorIn.placeholder = "Author Name (optional)";

    const selectedTags = new Set();
    const tagRow = document.createElement("div");
    tagRow.className = "comm-row";
    for (const tag of COMMUNITY_TAGS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "comm-pill";
      btn.textContent = tag;
      btn.addEventListener("click", () => {
        if (selectedTags.has(tag)) selectedTags.delete(tag);
        else if (selectedTags.size < 4) selectedTags.add(tag);
        btn.classList.toggle("active", selectedTags.has(tag));
      });
      tagRow.appendChild(btn);
    }

    const notesIn = document.createElement("textarea");
    notesIn.maxLength = 220;
    notesIn.placeholder = "Short notes / mission tips (optional, max 220 chars)";

    const msg = document.createElement("div");
    msg.id = "modal-msg";

    const submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.className = "rbxl-btn rbxl-btn-wide";
    submitBtn.textContent = "Publish & Copy Short Link";
    submitBtn.addEventListener("click", async () => {
      submitBtn.disabled = true;
      msg.textContent = "Publishing...";
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);

      const headers = { "content-type": "application/json" };
      const bypass = getSavedBypassKey();
      if (bypass) headers["x-bypass-key"] = bypass;

      try {
        const res = await fetch("./api/builds", {
          method: "POST",
          headers,
          signal: ctrl.signal,
          body: JSON.stringify({
            title: titleIn.value,
            author: authorIn.value,
            tags: [...selectedTags],
            notes: notesIn.value,
            code: exportBuild(),
            unlisted: false,
          }),
        });
        clearTimeout(timer);
        if (res.status >= 500) {
          throw new Error("Community Builds aren't available right now, this might be due to maintenance or Cloudflare issues, for now resort to alternative methods to share builds.");
        }
        const out = await res.json();
        if (!res.ok) {
          if (res.status === 403 && bypass) {
            localStorage.removeItem("ep-builder:bypass-key");
            renderPublish();
            return;
          }
          throw new Error(out.error || `HTTP ${res.status}`);
        }
        try {
          await navigator.clipboard.writeText(out.url);
        } catch {}
        renderBrowse();
      } catch (err) {
        clearTimeout(timer);
        const isNetErr = err.name === "AbortError" || err.name === "TypeError";
        msg.textContent = isNetErr
          ? "Community Builds aren't available right now, this might be due to maintenance or Cloudflare issues, for now resort to alternative methods to share builds."
          : err.message;
        submitBtn.disabled = false;
      }
    });

    form.append(titleIn, authorIn, tagRow, notesIn, msg, submitBtn);
    viewWrap.appendChild(form);
  };

  browseTab.addEventListener("click", renderBrowse);
  publishTab.addEventListener("click", renderPublish);

  modalBody.append(bannerBox, tabs, viewWrap);
  modalEl.hidden = false;

  if (defaultTab === "publish") renderPublish();
  else renderBrowse();

  fetch("./api/admin")
    .then((r) => (r.ok ? r.json() : null))
    .then((cfg) => {
      if (!cfg) return;
      adminCfg = {
        publishLocked: Boolean(cfg.publishLocked),
        lockReason: cfg.lockReason || "",
        bannerMsg: cfg.bannerMsg || "",
      };
      if (adminCfg.bannerMsg) {
        bannerBox.textContent = adminCfg.bannerMsg;
        bannerBox.hidden = false;
      }
      if (publishTab.classList.contains("active")) {
        renderPublish();
      }
    })
    .catch(() => {});
}

    
function openAdminModal() {
  modalCard.classList.add("wide-card");
  setModalHeader("Admin Build Moderation");
  modalBody.innerHTML = "";

  const adminKeyStorage = "ep-builder:admin-key";
  let savedKey = sessionStorage.getItem(adminKeyStorage) || "";

  const renderLogin = (errMsg = "") => {
    modalBody.innerHTML = "";
    const sub = document.createElement("div");
    sub.className = "studio-sub";
    sub.textContent = "Enter your ADMIN_KEY or Moderator Key to access moderation.";

    const keyInput = document.createElement("input");
    keyInput.type = "password";
    keyInput.className = "io-input";
    keyInput.placeholder = "ADMIN_KEY or mod_...";
    keyInput.value = savedKey;

    const msg = document.createElement("div");
    msg.id = "modal-msg";
    msg.textContent = errMsg;

    const unlockBtn = document.createElement("button");
    unlockBtn.type = "button";
    unlockBtn.className = "rbxl-btn rbxl-btn-wide";
    unlockBtn.textContent = "Unlock Moderation";

    const submitKey = async () => {
      const candidate = keyInput.value.trim();
      if (!candidate) return;
      unlockBtn.disabled = true;
      msg.textContent = "Verifying key...";

      try {
        const res = await fetch("./api/admin?whoami=1", {
          headers: { "x-admin-key": candidate },
        });
        if (!res.ok) {
          sessionStorage.removeItem(adminKeyStorage);
          unlockBtn.disabled = false;
          msg.textContent = "Invalid key.";
          return;
        }
        const info = await res.json();
        if (info.role === "publisher") {
          unlockBtn.disabled = false;
          msg.textContent = "Inaccessible";
          return;
        }
        savedKey = candidate;
        sessionStorage.setItem(adminKeyStorage, savedKey);
        renderShell(info.role || "mod", info.label || "Moderator");
      } catch (err) {
        unlockBtn.disabled = false;
        msg.textContent = `Error: ${err.message}`;
      }
    };

    unlockBtn.addEventListener("click", submitKey);
    keyInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitKey();
    });

    modalBody.append(sub, keyInput, msg, unlockBtn);
    keyInput.focus();
  };
  const renderShell = (role, label) => {
    modalBody.innerHTML = "";
    const isOwner = role === "admin";
    setModalHeader(isOwner ? "Admin" : `Moderator (${label})`);

    const tabs = document.createElement("div");
    tabs.className = "comm-tabs";

    const buildsTab = document.createElement("button");
    buildsTab.type = "button";
    buildsTab.className = "rbxl-btn active";
    buildsTab.textContent = "Builds";

    const controlsTab = document.createElement("button");
    controlsTab.type = "button";
    controlsTab.className = "rbxl-btn";
    controlsTab.textContent = isOwner ? "Controls" : "Banner";

    const modKeysTab = document.createElement("button");
    modKeysTab.type = "button";
    modKeysTab.className = "rbxl-btn";
    modKeysTab.textContent = "Staff Keys";

    if (isOwner) tabs.append(buildsTab, controlsTab, modKeysTab);
    else tabs.append(buildsTab, controlsTab);

    const viewWrap = document.createElement("div");
    viewWrap.style.width = "100%";
    viewWrap.style.flex = "1";
    viewWrap.style.display = "flex";
    viewWrap.style.flexDirection = "column";
    viewWrap.style.gap = "8px";

    const setActiveTab = (activeBtn) => {
      for (const b of [buildsTab, controlsTab, modKeysTab]) {
        b.classList.toggle("active", b === activeBtn);
      }
    };

    const renderBuildsTab = () => {
      setActiveTab(buildsTab);
      viewWrap.innerHTML = "";

      let includeUnlisted = false;
      const checkedIds = new Set();
      let currentBuilds = [];

      const bar = document.createElement("div");
      bar.className = "comm-row";

      const selectAllBtn = document.createElement("button");
      selectAllBtn.type = "button";
      selectAllBtn.className = "comm-pill";
      selectAllBtn.textContent = "Select All";

      const unlistedBtn = document.createElement("button");
      unlistedBtn.type = "button";
      unlistedBtn.className = "comm-pill";
      unlistedBtn.textContent = "Unlisted: Hidden";

      const delSelectedBtn = document.createElement("button");
      delSelectedBtn.type = "button";
      delSelectedBtn.className = "comm-pill rbxl-btn-danger";
      delSelectedBtn.textContent = "Delete Selected (0)";

      let confirmArmed = false;
      const syncDelBtn = () => {
        confirmArmed = false;
        delSelectedBtn.textContent = `Delete Selected (${checkedIds.size})`;
        delSelectedBtn.disabled = checkedIds.size === 0;
      };

      const searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.className = "comm-search";
      searchInput.placeholder = "Filter by title, author, starter, or 6-char ID...";

      const listEl = document.createElement("div");
      listEl.className = "comm-list";

      const loadAdminBuilds = async () => {
        listEl.innerHTML = `<div class="studio-sub">Loading builds...</div>`;
        checkedIds.clear();
        syncDelBtn();

        try {
          const params = new URLSearchParams({ admin: "1" });
          if (includeUnlisted) params.set("unlisted", "1");
          if (searchInput.value.trim()) params.set("q", searchInput.value.trim());

          const res = await fetch(`./api/builds?${params.toString()}`, {
            headers: { "x-admin-key": savedKey },
          });
          if (res.status === 401) {
            sessionStorage.removeItem(adminKeyStorage);
            renderLogin("Session expired or key revoked.");
            return;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);

          const { builds } = await res.json();
          currentBuilds = builds || [];
          listEl.innerHTML = "";

          if (!currentBuilds.length) {
            listEl.innerHTML = `<div class="studio-sub">No builds found.</div>`;
            return;
          }

          for (const b of currentBuilds) {
            const card = document.createElement("div");
            card.className = "comm-card admin-row";

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "admin-check";

            const toggleRow = (forceState) => {
              const next = typeof forceState === "boolean" ? forceState : !checkedIds.has(b.id);
              cb.checked = next;
              if (next) checkedIds.add(b.id);
              else checkedIds.delete(b.id);
              card.classList.toggle("checked", next);
              syncDelBtn();
            };

            cb.addEventListener("click", (e) => {
              e.stopPropagation();
              toggleRow(cb.checked);
            });
            card.addEventListener("click", () => toggleRow());

            const infoWrap = document.createElement("div");
            infoWrap.style.flex = "1";

            const titleEl = document.createElement("div");
            titleEl.className = "comm-card-title";
            titleEl.textContent = `${b.title} [${b.id}]${b.unlisted ? " (Unlisted)" : ""}`;

            const metaEl = document.createElement("div");
            metaEl.className = "comm-card-meta";
            const modeLabel = b.mode === "fc" ? "FC" : "Legacy";
            metaEl.textContent = `${modeLabel} • ${b.starter} • by ${b.author} • ▲ ${b.upvotes}`;

            infoWrap.append(titleEl, metaEl);
            if (b.notes) {
              const notesEl = document.createElement("div");
              notesEl.className = "comm-card-notes";
              notesEl.textContent = b.notes;
              infoWrap.appendChild(notesEl);
            }

            card.append(cb, infoWrap);
            listEl.appendChild(card);
          }
        } catch (err) {
          listEl.innerHTML = `<div class="studio-sub">Error: ${err.message}</div>`;
        }
      };

      selectAllBtn.addEventListener("click", () => {
        const allSelected = currentBuilds.length > 0 && checkedIds.size === currentBuilds.length;
        for (const row of listEl.querySelectorAll(".admin-row")) {
          const cb = row.querySelector(".admin-check");
          if (cb && cb.checked === allSelected) row.click();
        }
      });

      unlistedBtn.addEventListener("click", () => {
        includeUnlisted = !includeUnlisted;
        unlistedBtn.classList.toggle("active", includeUnlisted);
        unlistedBtn.textContent = includeUnlisted ? "Unlisted: Shown" : "Unlisted: Hidden";
        loadAdminBuilds();
      });

      delSelectedBtn.addEventListener("click", async () => {
        if (!checkedIds.size) return;
        if (!confirmArmed) {
          confirmArmed = true;
          delSelectedBtn.textContent = `Confirm Delete (${checkedIds.size})?`;
          setTimeout(() => {
            if (confirmArmed) syncDelBtn();
          }, 3000);
          return;
        }

        delSelectedBtn.disabled = true;
        delSelectedBtn.textContent = "Deleting...";
        try {
          const res = await fetch("./api/builds", {
            method: "DELETE",
            headers: {
              "content-type": "application/json",
              "x-admin-key": savedKey,
            },
            body: JSON.stringify({ ids: [...checkedIds] }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await loadAdminBuilds();
        } catch (err) {
          delSelectedBtn.textContent = `Failed (${err.message})`;
          setTimeout(syncDelBtn, 2500);
        }
      });

      let searchTimer = null;
      searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(loadAdminBuilds, 250);
      });

      bar.append(selectAllBtn, unlistedBtn, delSelectedBtn);
      viewWrap.append(bar, searchInput, listEl);
      syncDelBtn();
      loadAdminBuilds();
    };
    const postAdminAction = async (payload) => {
      const res = await fetch("./api/admin", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-admin-key": savedKey,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        sessionStorage.removeItem(adminKeyStorage);
        renderLogin("Session expired or unauthorized.");
        return null;
      }
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || `HTTP ${res.status}`);
      return out;
    };

    const renderControlsTab = async () => {
      setActiveTab(controlsTab);
      viewWrap.innerHTML = `<div class="studio-sub">Loading controls...</div>`;

      let publishLocked = false;
      let lockReason = "";
      let bannerMsg = "";

      try {
        const res = await fetch("./api/admin");
        if (res.ok) {
          const data = await res.json();
          publishLocked = Boolean(data.publishLocked);
          lockReason = data.lockReason || "";
          bannerMsg = data.bannerMsg || "";
        }
      } catch {}

      viewWrap.innerHTML = "";
      const form = document.createElement("div");
      form.className = "comm-form";

      const bannerIn = document.createElement("input");
      bannerIn.type = "text";
      bannerIn.maxLength = 180;
      bannerIn.placeholder = "Community banner message (leave empty to hide)";
      bannerIn.value = bannerMsg;

      const msg = document.createElement("div");
      msg.id = "modal-msg";

      if (!isOwner) {
        const saveBannerBtn = document.createElement("button");
        saveBannerBtn.type = "button";
        saveBannerBtn.className = "rbxl-btn rbxl-btn-wide";
        saveBannerBtn.textContent = "Save Community Banner";
        saveBannerBtn.addEventListener("click", async () => {
          msg.textContent = "Saving banner...";
          try {
            const out = await postAdminAction({
              action: "save_banner",
              bannerMsg: bannerIn.value,
            });
            if (out) msg.textContent = "Community banner updated.";
          } catch (err) {
            msg.textContent = err.message;
          }
        });
        form.append(bannerIn, saveBannerBtn, msg);
        viewWrap.appendChild(form);
        return;
      }

      const lockToggle = document.createElement("button");
      lockToggle.type = "button";
      lockToggle.className = "rbxl-btn rbxl-btn-wide";
      const syncLockBtn = () => {
        lockToggle.textContent = publishLocked ? "Publishing: LOCKED" : "Publishing: Open";
        lockToggle.classList.toggle("rbxl-btn-danger", publishLocked);
      };
      syncLockBtn();
      lockToggle.addEventListener("click", () => {
        publishLocked = !publishLocked;
        syncLockBtn();
      });

      const reasonIn = document.createElement("input");
      reasonIn.type = "text";
      reasonIn.maxLength = 180;
      reasonIn.placeholder = "Lockdown reason (shown when publishing is locked)";
      reasonIn.value = lockReason;

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "rbxl-btn rbxl-btn-wide";
      saveBtn.textContent = "Save Controls";
      saveBtn.addEventListener("click", async () => {
        msg.textContent = "Saving...";
        try {
          const out = await postAdminAction({
            action: "save_settings",
            publishLocked,
            lockReason: reasonIn.value,
            bannerMsg: bannerIn.value,
          });
          if (out) msg.textContent = "Controls saved.";
        } catch (err) {
          msg.textContent = err.message;
        }
      });

      const actionRow = document.createElement("div");
      actionRow.className = "comm-row";

      const clearLimitsBtn = document.createElement("button");
      clearLimitsBtn.type = "button";
      clearLimitsBtn.className = "comm-pill";
      clearLimitsBtn.textContent = "Clear Rate Limits";
      clearLimitsBtn.addEventListener("click", async () => {
        msg.textContent = "Clearing...";
        try {
          const out = await postAdminAction({ action: "clear_ratelimits" });
          if (out) msg.textContent = out.message || "Rate limits cleared.";
        } catch (err) {
          msg.textContent = err.message;
        }
      });

      const purgeBtn = document.createElement("button");
      purgeBtn.type = "button";
      purgeBtn.className = "comm-pill";
      purgeBtn.textContent = "Purge Expired Builds";
      purgeBtn.addEventListener("click", async () => {
        msg.textContent = "Purging...";
        try {
          const out = await postAdminAction({ action: "purge_expired" });
          if (out) msg.textContent = `Purged ${out.deleted || 0} expired build(s).`;
        } catch (err) {
          msg.textContent = err.message;
        }
      });

      actionRow.append(clearLimitsBtn, purgeBtn);
      form.append(lockToggle, reasonIn, bannerIn, saveBtn, actionRow, msg);
      viewWrap.appendChild(form);
    };
    const renderModKeysTab = () => {
      setActiveTab(modKeysTab);
      viewWrap.innerHTML = "";

      let selectedRole = "mod";
      const form = document.createElement("div");
      form.className = "comm-form";

      const row = document.createElement("div");
      row.className = "comm-row";

      const labelIn = document.createElement("input");
      labelIn.type = "text";
      labelIn.maxLength = 32;
      labelIn.className = "comm-search";
      labelIn.style.flex = "1";
      labelIn.placeholder = "Label";

      const roleBtn = document.createElement("button");
      roleBtn.type = "button";
      roleBtn.className = "comm-pill active";
      roleBtn.textContent = "Role: Mod";
      roleBtn.addEventListener("click", () => {
        selectedRole = selectedRole === "mod" ? "publisher" : "mod";
        roleBtn.textContent = selectedRole === "mod" ? "Role: Mod" : "Role: Publisher";
      });

      const lenIn = document.createElement("input");
      lenIn.type = "number";
      lenIn.min = "16";
      lenIn.max = "64";
      lenIn.value = "32";
      lenIn.title = "Key length (16–64 characters)";
      lenIn.className = "comm-search";
      lenIn.style.width = "64px";

      const genBtn = document.createElement("button");
      genBtn.type = "button";
      genBtn.className = "rbxl-btn";
      genBtn.textContent = "Generate";

      row.append(labelIn, roleBtn, lenIn, genBtn);

      const newKeyBox = document.createElement("input");
      newKeyBox.type = "text";
      newKeyBox.readOnly = true;
      newKeyBox.className = "io-input";
      newKeyBox.hidden = true;

      const msg = document.createElement("div");
      msg.id = "modal-msg";

      const listEl = document.createElement("div");
      listEl.className = "comm-list";

      const loadKeys = async () => {
        listEl.innerHTML = `<div class="studio-sub">Loading staff keys...</div>`;
        try {
          const out = await postAdminAction({ action: "list_mod_keys" });
          if (!out) return;
          listEl.innerHTML = "";
          const keys = out.keys || [];
          if (!keys.length) {
            listEl.innerHTML = `<div class="studio-sub">No active staff keys.</div>`;
            return;
          }

          for (const k of keys) {
            const card = document.createElement("div");
            card.className = "comm-card";

            const top = document.createElement("div");
            top.className = "comm-card-top";

            const info = document.createElement("div");
            const titleEl = document.createElement("div");
            titleEl.className = "comm-card-title";
            const badge = k.role === "publisher" ? "Publisher" : "Moderator";
            titleEl.textContent = `${k.label} [${k.id}] • ${badge}`;

            const metaEl = document.createElement("div");
            metaEl.className = "comm-card-meta";
            metaEl.textContent = `Created ${new Date(k.created_at).toLocaleDateString()}`;
            info.append(titleEl, metaEl);

            const revokeBtn = document.createElement("button");
            revokeBtn.type = "button";
            revokeBtn.className = "rbxl-btn rbxl-btn-danger";
            revokeBtn.textContent = "Revoke";
            let armed = false;

            revokeBtn.addEventListener("click", async () => {
              if (!armed) {
                armed = true;
                revokeBtn.textContent = "Confirm?";
                setTimeout(() => {
                  if (armed) {
                    armed = false;
                    revokeBtn.textContent = "Revoke";
                  }
                }, 2500);
                return;
              }
              revokeBtn.disabled = true;
              try {
                const res = await postAdminAction({ action: "revoke_mod_key", id: k.id });
                if (res) card.remove();
              } catch (err) {
                msg.textContent = err.message;
                revokeBtn.disabled = false;
              }
            });

            top.append(info, revokeBtn);
            card.appendChild(top);
            listEl.appendChild(card);
          }
        } catch (err) {
          listEl.innerHTML = `<div class="studio-sub">Error: ${err.message}</div>`;
        }
      };

      genBtn.addEventListener("click", async () => {
        genBtn.disabled = true;
        msg.textContent = "Generating key...";
        const desiredLen = Math.min(64, Math.max(16, Number(lenIn.value) || 32));
        lenIn.value = String(desiredLen);
        try {
          const out = await postAdminAction({
            action: "create_mod_key",
            label: labelIn.value,
            role: selectedRole,
            length: desiredLen,
          });
          if (out?.rawKey) {
            newKeyBox.value = out.rawKey;
            newKeyBox.hidden = false;
            newKeyBox.select();
            try {
              await navigator.clipboard.writeText(out.rawKey);
              msg.textContent = `Copied ${out.role} key for "${out.label}" — save it now, it won't be shown again.`;
            } catch {
              msg.textContent = `Generated ${out.role} key for "${out.label}" — copy it now, it won't be shown again.`;
            }
            labelIn.value = "";
            await loadKeys();
          }
        } catch (err) {
          msg.textContent = err.message;
        }
        genBtn.disabled = false;
      });

      form.append(row, newKeyBox, msg, listEl);
      viewWrap.appendChild(form);
      loadKeys();
    };

    buildsTab.addEventListener("click", renderBuildsTab);
    controlsTab.addEventListener("click", renderControlsTab);
    modKeysTab.addEventListener("click", renderModKeysTab);

    modalBody.append(tabs, viewWrap);
    renderBuildsTab();
  };

  modalEl.hidden = false;
  if (savedKey) {
    fetch("./api/admin?whoami=1", { headers: { "x-admin-key": savedKey } })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info && info.role !== "publisher") {
          renderShell(info.role || "mod", info.label || "Moderator");
        } else {
          sessionStorage.removeItem(adminKeyStorage);
          savedKey = "";
          renderLogin("Session expired.");
        }
      })
      .catch(() => renderLogin());
  } else {
    renderLogin();
  }
}

function openWikiDrawer(targetId) {
  let title = "";
  let wiki = null;

  if (state.nodes[targetId]) {
    const node = state.nodes[targetId];
    title = node.perk;
    wiki = getPerkInfo(node)?.wiki;
  } else if (state.mode === "fc" && state.perks?.combat?.[targetId]) {
    const entry = state.perks.combat[targetId];
    title = entry.name;
    wiki = entry.wiki;
  }

  if (!wiki) return;

  wikiTitle.textContent = title;
  wikiScroll.innerHTML = "";

  if (wiki.desc) {
    const descEl = document.createElement("div");
    descEl.className = "wiki-desc";
    descEl.innerHTML = renderWikiRichText(wiki.desc);
    wikiScroll.appendChild(descEl);
  }

  const sections = Object.entries(wiki.details || {}).sort(
    (a, b) => (a[1].order || 99) - (b[1].order || 99)
  );

  for (const [secName, sec] of sections) {
    const secEl = document.createElement("div");
    secEl.className = "wiki-section";

    const h3 = document.createElement("div");
    h3.className = "wiki-sec-title";
    h3.textContent = secName;
    secEl.appendChild(h3);

    const overviewText = sec.overview || sec.desc;
    if (overviewText) {
      const ov = document.createElement("div");
      ov.innerHTML = renderWikiRichText(overviewText);
      secEl.appendChild(ov);
    }

    const tbl = sec.table || sec;
    if (Array.isArray(tbl.tableDetails) && Array.isArray(tbl.tableContains)) {
      const table = document.createElement("table");
      table.className = "wiki-table";

      if (Array.isArray(tbl.tableWidths)) {
        const colgroup = document.createElement("colgroup");
        for (const w of tbl.tableWidths) {
          const col = document.createElement("col");
          col.style.width = `${w * 100}%`;
          colgroup.appendChild(col);
        }
        table.appendChild(colgroup);
      }

      const thead = document.createElement("thead");
      const trHead = document.createElement("tr");
      for (const h of tbl.tableDetails) {
        const th = document.createElement("th");
        th.innerHTML = renderWikiRichText(h);
        trHead.appendChild(th);
      }
      thead.appendChild(trHead);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");
      for (const rowCells of tbl.tableContains) {
        const tr = document.createElement("tr");
        for (let c = 0; c < tbl.tableDetails.length; c++) {
          const td = document.createElement("td");
          td.innerHTML = renderWikiRichText(rowCells[c] ?? "");
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      secEl.appendChild(table);
    }

    for (const item of sec.list || []) {
      const m = /^(\s*)(.*)$/.exec(item);
      const level = Math.min(2, m[1].length);
      const bullet = level === 0 ? "• " : level === 1 ? "◦ " : "▪ ";
      const p = document.createElement("p");
      p.className = `wiki-bullet lvl-${level}`;
      p.innerHTML = bullet + renderWikiRichText(m[2]);
      secEl.appendChild(p);
    }

    wikiScroll.appendChild(secEl);
  }

  wikiDrawer.hidden = false;
}

function syncFilterButtons() {
  filterCats.clear();
  filterCatsEl.innerHTML = "";
  const cats =
    state.mode === "fc"
      ? [
          ["minor", "Minor Perks"],
          ["major", "Major Perks"],
        ]
      : [
          ["minor", "Minor Perks"],
          ["weapon", "Weapon Perks"],
          ["class", "Class Perks"],
          ["unique", "Unique Perks"],
        ];

  for (const [key, label] of cats) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hud-btn filter-cat";
    btn.dataset.cat = key;
    btn.textContent = label;
    btn.addEventListener("click", () => {
      if (filterCats.has(key)) filterCats.delete(key);
      else filterCats.add(key);
      btn.classList.toggle("active", filterCats.has(key));
      refreshVisuals();
    });
    filterCatsEl.appendChild(btn);
  }
}

function nodeMatchesFilter(node) {
  const terms = filterInput.value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (!terms.length && !filterCats.size) return null;

  const perk = (node.perk || "").toLowerCase();
  const cat = (node.category || "").toLowerCase();
  const info = getPerkInfo(node);
  const affects = Array.isArray(info?.affects) ? info.affects.join(" ").toLowerCase() : "";

  let catHit = true;
  if (filterCats.size > 0) {
    if (state.mode === "fc") {
      catHit = filterCats.has(cat);
    } else {
      catHit =
        (filterCats.has("minor") && cat === "minor") ||
        (filterCats.has("weapon") && (cat === "weapon" || cat === "mastery")) ||
        (filterCats.has("class") && (node.nodeType === "class" || cat === "class")) ||
        (filterCats.has("unique") && (cat === "unique" || cat === "major"));
    }
  }

  const termHit =
    terms.length === 0 || terms.some((t) => perk.includes(t) || affects.includes(t));

  return catHit && termHit;
}

function openSettingsModal() {
  modalCard.classList.remove("wide-card");
  setModalHeader("Build Settings");
  modalBody.innerHTML = "";

  const hintBox = document.createElement("div");
  hintBox.className = "settings-hint-box";
  hintBox.textContent = "Hover over a setting to see what it does.";
  const bindHint = (el, text) => {
    el.addEventListener("pointerenter", () => { hintBox.textContent = text; });
    el.addEventListener("pointerleave", () => {
      hintBox.textContent = "Hover over a setting to see what it does.";
    });
  };

  const caresBtn = document.createElement("button");
  caresBtn.type = "button";
  caresBtn.className = "rbxl-btn settings-cares-btn";
  const syncCares = () => {
    caresBtn.textContent = state.cares ? "I don't care" : "I care";
  };
  syncCares();
  caresBtn.addEventListener("click", () => {
    state.cares = !state.cares;
    syncCares();
    refreshVisuals();
  });
  bindHint(caresBtn, "Toggle sandbox mode to bypass point caps, prerequisites, and limits.");

  const stack = document.createElement("div");
  stack.className = "settings-stack";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.className = "rbxl-btn rbxl-btn-wide";
  startBtn.textContent =
    state.mode === "fc"
      ? `Starting Perk: ${state.startPerk || "None"}`
      : `Starting Class: ${state.startClass || "None"}`;
  startBtn.addEventListener("click", openStartModal);
  bindHint(
    startBtn,
    state.mode === "fc"
      ? "Opens the specialization picker to switch your starting perk."
      : "Opens the class picker to switch your starting class."
  );
  stack.appendChild(startBtn);

  if (state.mode === "legacy") {
    const legendsBtn = document.createElement("button");
    legendsBtn.type = "button";
    legendsBtn.className = "rbxl-btn rbxl-btn-wide";
    const syncLegends = () => {
      legendsBtn.textContent = `Legends Gamepass: ${state.legends ? "Yes" : "No"}`;
    };
    syncLegends();
    bindHint(legendsBtn, "Switches between the 74-point cap (Level 75) and 99-point cap (Level 100).");

    let armed = false;
    legendsBtn.addEventListener("click", () => {
      const stats = getBuildStats();
      const needsWarn = state.legends && !state.cares && stats.points > 75;
      if (!needsWarn || armed) {
        armed = false;
        state.legends = !state.legends;
        if (!state.cares && getBuildStats().points > maxPoints()) respecBuild();
        syncLegends();
        refreshVisuals();
      } else {
        armed = true;
        legendsBtn.textContent = "Clears build over 75 pts - click again";
        setTimeout(() => {
          if (armed) {
            armed = false;
            syncLegends();
          }
        }, 2500);
      }
    });
    stack.appendChild(legendsBtn);
  }

  const modeBtn = document.createElement("button");
  modeBtn.type = "button";
  modeBtn.className = "rbxl-btn rbxl-btn-wide";
  modeBtn.textContent =
    state.mode === "fc" ? "Mode: Freelancer's Cut" : "Build Type: Legacy";
  modeBtn.addEventListener("click", async () => {
    modalEl.hidden = true;
    await switchMode(state.mode === "legacy" ? "fc" : "legacy");
  });
  bindHint(modeBtn, "Switch between Entry Point Legacy and Freelancer's Cut skill trees.");
  stack.appendChild(modeBtn);

  const ghBtn = document.createElement("a");
  ghBtn.href = ["https:/", "github.com", "gold-tophat", "entrypoint-builder"].join("/");
  ghBtn.target = "_blank";
  ghBtn.rel = "noopener noreferrer";
  ghBtn.className = "rbxl-btn rbxl-btn-wide";
  ghBtn.innerHTML = `<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg><span>GitHub</span>`;
  bindHint(ghBtn, "Open the EntryPoint Builder GitHub repository and .rbxl source.");
  stack.appendChild(ghBtn);

  modalBody.append(caresBtn, stack, hintBox);
  modalEl.hidden = false;
}

function openBuildModal() {
  modalCard.classList.remove("wide-card");
  setModalHeader("Build Import/Export");
  modalBody.innerHTML = "";

  const p1 = document.createElement("div");
  p1.className = "io-copy";
  p1.innerHTML = `This feature is <span class="warn-red">STILL likely experimental</span>, do not trust the build importer unless you've backed up your current build.`;

  const p2 = document.createElement("div");
  p2.className = "io-copy";
  p2.textContent =
    "Builder Codes are still human readable (partially), as they are JSON encoded. Copy/Paste your Builder Code in the field below.";

  const box = document.createElement("input");
  box.type = "text";
  box.className = "io-input";
  box.placeholder = "Builder Code";

  const msg = document.createElement("div");
  msg.id = "modal-msg";

  const row = document.createElement("div");
  row.className = "io-btn-row";

  const impBtn = document.createElement("button");
  impBtn.type = "button";
  impBtn.className = "rbxl-btn";
  impBtn.textContent = "Import";
  impBtn.addEventListener("click", async () => {
    try {
      await importBuild(box.value);
      modalEl.hidden = true;
    } catch (err) {
      msg.textContent = err.message;
    }
  });

  const expBtn = document.createElement("button");
  expBtn.type = "button";
  expBtn.className = "rbxl-btn";
  expBtn.textContent = "Export";
  expBtn.addEventListener("click", () => {
    box.value = exportBuild();
    box.focus();
    box.select();
    msg.textContent = "";
  });

  const linkBtn = document.createElement("button");
  linkBtn.type = "button";
  linkBtn.className = "rbxl-btn";
  linkBtn.textContent = "Copy Link";
  linkBtn.addEventListener("click", async () => {
    if (!state.rootId) {
      msg.textContent =
        state.mode === "fc" ? "Pick a starting perk first." : "Pick a starting class first.";
      return;
    }
    const url = `${SHARE_ORIGIN}?code=${encodeShareCode(exportBuild())}`;
    box.value = url;
    try {
      await navigator.clipboard.writeText(url);
      msg.textContent = "Link copied.";
    } catch {
      box.focus();
      box.select();
      msg.textContent = "Copy the link above.";
    }
  });

  row.append(impBtn, expBtn, linkBtn);
  modalBody.append(p1, p2, box, msg, row);
  modalEl.hidden = false;
}

function buildStatisticsText() {
  if (!state.rootId) {
    return state.mode === "fc" ? "No starting perk selected." : "No starting class selected.";
  }

  const minorCounts = new Map();
  const majorCounts = new Map();

  for (const id of state.selected) {
    const node = state.nodes[id];
    if (!node || !node.perk || (state.mode === "legacy" && node.nodeType === "class")) continue;
    const cat = (node.category || "").toLowerCase();
    if (cat === "minor" || (state.mode === "legacy" && state.perks?.minor?.[node.perk])) {
      minorCounts.set(node.perk, (minorCounts.get(node.perk) || 0) + 1);
    } else {
      majorCounts.set(node.perk, (majorCounts.get(node.perk) || 0) + 1);
    }
  }

  const stats = getBuildStats();
  const header =
    state.mode === "fc"
      ? `Start: ${state.startPerk} | ${stats.points}/${maxPoints()} pts`
      : `Class: ${stats.classTitle} | Level ${stats.points + 1} (${stats.points}/${maxPoints()} pts)`;

  const lines = [header, ""];

  const sortedMajors = [...majorCounts.keys()].sort();
  if (sortedMajors.length) {
    lines.push(state.mode === "fc" ? "- Major Perks -" : "- Major Perks & Masteries -");
    for (const perk of sortedMajors) {
      lines.push(state.mode === "fc" ? `${perk} ${majorCounts.get(perk)}` : `• ${perk}`);
    }
    lines.push("");
  }

  const sortedMinors = [...minorCounts.keys()].sort();
  if (sortedMinors.length) {
    lines.push(state.mode === "fc" ? "- Minor Perks -" : "- Stacked Bonuses -");
    for (const perk of sortedMinors) {
      const count = minorCounts.get(perk);
      if (state.mode === "fc") {
        const fmt = fcMinorTemplates[perk];
        lines.push(fmt ? `${count}x ${perk} - ${fmt(count)}` : `${count}x ${perk}`);
      } else {
        const info = state.perks?.minor?.[perk];
        const fmt = LEGACY_MINOR_TEMPLATES[perk];
        if (info && fmt) {
          const v1 = count * (info.per || 0);
          const v2 = count * (info.per2 || 0);
          lines.push(`${count}x ${perk} - ${fmt(v1, v2)}`);
        } else {
          lines.push(`${count}x ${perk}`);
        }
      }
    }
  }

  if (state.mode === "fc" && state.combatSelected.size > 0) {
    const combatCounts = new Map();
    const combatMap = state.perks?.combat || {};
    for (const id of state.combatSelected) {
      const entry = combatMap[id];
      if (entry) combatCounts.set(entry.name, (combatCounts.get(entry.name) || 0) + 1);
    }

    const sortedCombat = [...combatCounts.keys()].sort();
    lines.push("");
    lines.push(`- Combat Training (${state.combatSelected.size}/${state.combatMaxPoints} pts) -`);
    for (const name of sortedCombat) {
      const count = combatCounts.get(name);
      const fmt = COMBAT_TEMPLATES[name];
      lines.push(count > 1 && fmt ? `${count}x ${name} - ${fmt(count)}` : `${count}x ${name}`);
    }
  }

  return lines.join("\n");
}


function openStatsModal() {
  modalCard.classList.remove("wide-card");
  setModalHeader(
    "Build Statistics",
    "This automatically calculates your statistics in the current build state, copyable too.",
    true
  );
  modalBody.innerHTML = "";
  const box = document.createElement("textarea");
  box.readOnly = true;
  box.className = "stats-panel";
  box.value = buildStatisticsText();
  modalBody.appendChild(box);
  modalEl.hidden = false;
}

function syncMasteryOrder() {
  for (let i = masteryOrder.length - 1; i >= 0; i--) {
    if (!state.selected.has(masteryOrder[i])) masteryOrder.splice(i, 1);
  }
  for (const id of state.selected) {
    if (isWeaponMastery(state.nodes[id]) && !masteryOrder.includes(id)) masteryOrder.push(id);
  }
}

function pruneOrphans() {
  if (!state.rootId || !state.selected.has(state.rootId)) {
    state.selected.clear();
    masteryOrder.length = 0;
    return;
  }
  const keep = new Set([state.rootId]);
  const queue = [state.rootId];
  for (let head = 0; head < queue.length; head++) {
    const curr = queue[head];
    for (const nxt of state.adj[curr] || []) {
      if (state.selected.has(nxt) && !keep.has(nxt)) {
        keep.add(nxt);
        queue.push(nxt);
      }
    }
  }
  state.selected = keep;
  syncMasteryOrder();
}

function onNodeClick(id) {
  const node = state.nodes[id];
  if (!node) return;

  if (!state.rootId) {
    if (state.mode === "fc") {
      const perkEntry = Object.entries(state.fcStartPerks).find(([, nid]) => nid === id);
      if (!perkEntry) {
        refreshVisuals("Pick a starting perk first");
        return;
      }
      state.rootId = id;
      state.startPerk = perkEntry[0];
      state.selected.add(id);
      refreshVisuals();
      return;
    }

    if (node.nodeType !== "class") {
      refreshVisuals("Pick a starting class first");
      return;
    }
    state.rootId = id;
    state.startClass = innerClassName(node);
    state.selected.add(id);
    refreshVisuals();
    return;
  }

  if (state.selected.has(id)) {
    if (!state.cares && !canRemoveNode(id)) {
      refreshVisuals("Required by another perk");
      return;
    }

    const removingMerc =
      state.mode === "legacy" && node.nodeType === "class" && innerClassName(node) === "Mercenary";

    if (id === state.rootId) {
      state.rootId = null;
      if (state.mode === "fc") state.startPerk = "";
      else state.startClass = "";
    }

    state.selected.delete(id);
    if (state.mode === "legacy") {
      syncMasteryOrder();
      if (!state.cares && removingMerc) {
        while (masteryOrder.length > 1) {
          state.selected.delete(masteryOrder.pop());
        }
        pruneOrphans();
      }
    }

    refreshVisuals();
    return;
  }

  const path = findShortestPath(id);
  if (!path) return;

  const stats = getBuildStats();
  if (!state.cares && stats.points + path.length > maxPoints()) {
    refreshVisuals(`Need ${path.length} pts (${maxPoints() - stats.points} left)`);
    return;
  }

  if (state.mode === "legacy") {
    let newWeapons = 0;
    let newClasses = 0;
    let addsMercenary = false;
    for (const stepId of path) {
      const step = state.nodes[stepId];
      if (!step) continue;
      if (isWeaponMastery(step)) newWeapons += 1;
      if (step.nodeType === "class") {
        newClasses += 1;
        if (innerClassName(step) === "Mercenary") addsMercenary = true;
      }
    }

    const effectiveMaxWeapons = addsMercenary ? 2 : stats.maxWeapons;
    if (!state.cares && stats.classCount + newClasses > 2) {
      refreshVisuals(`${stats.classTitle}s cannot take this perk`);
      return;
    }
    if (!state.cares && stats.weapons + newWeapons > effectiveMaxWeapons) {
      refreshVisuals("Weapon Mastery limit reached");
      return;
    }
  }

  for (const stepId of path) state.selected.add(stepId);
  if (state.mode === "legacy") syncMasteryOrder();
  refreshVisuals();
}

function toggleCinematicMode(input = lastPointerType) {
  const hide = !bottomHudEl.hidden;
  bottomHudEl.hidden = hide;
  if (cinematicNotice) {
    cinematicNotice.textContent =
      input === "touch"
        ? "YOU ARE IN CINEMATIC MODE, TAP SOMEWHERE EMPTY FOUR TIMES IN QUICK SUCCESSION TO EXIT"
        : "YOU ARE IN CINEMATIC MODE, PRESS F2 OR X TO EXIT";
    cinematicNotice.hidden = !hide;
  }
  if (hide && filterPop) filterPop.hidden = true;
  clearTouchInspect();
}

function renderTree() {
  const ns = ["http:/", "www.w3.org", "2000", "svg"].join("/");
  const canHover = window.matchMedia("(hover: hover)").matches;
  const w = stageW();
  const h = stageH();

  stage.style.width = `${w}px`;
  stage.style.height = `${h}px`;
  edgesSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  edgesSvg.removeAttribute("preserveAspectRatio");
  edgesSvg.innerHTML = "";
  nodesEl.innerHTML = "";
  nodeButtons.clear();
  edgeLines.length = 0;

  for (const [a, b] of state.edges) {
    const na = state.nodes[a];
    const nb = state.nodes[b];
    if (!na || !nb) continue;

    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", String(na.x * w));
    line.setAttribute("y1", String(na.y * h));
    line.setAttribute("x2", String(nb.x * w));
    line.setAttribute("y2", String(nb.y * h));
    edgesSvg.appendChild(line);
    edgeLines.push({ a, b, el: line });
  }

  for (const [id, node] of Object.entries(state.nodes)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "node";
    btn.style.left = `${node.x * 100}%`;
    btn.style.top = `${node.y * 100}%`;

    const scaleH =
      state.mode === "fc"
        ? (node.category || "").toLowerCase() === "major"
          ? 0.03
          : 0.02
        : node.h;
    const diameter = Math.round(scaleH * h);
    btn.style.width = `${diameter}px`;
    btn.style.height = `${diameter}px`;
    btn.style.aspectRatio = "1 / 1";

    if (node.perk) {
      const img = document.createElement("img");
      img.src = iconUrl(node.perk, state.mode);
      img.alt = node.perk;
      img.draggable = false;
      btn.appendChild(img);
    }

    btn.addEventListener("pointerdown", (e) => {
      lastPointerType = e.pointerType || "mouse";
    });
    btn.addEventListener("pointerenter", (e) => {
      if (canHover && e.pointerType === "mouse") showTooltip(id, e.clientX, e.clientY);
    });
    btn.addEventListener("pointermove", (e) => {
      if (canHover && e.pointerType === "mouse" && !tooltipEl.hidden) {
        positionTooltip(e.clientX, e.clientY);
      }
    });
    btn.addEventListener("pointerleave", hideTooltip);
    btn.addEventListener("click", () => {
      if (lastPointerType === "touch") {
        if (inspectedTouchId !== id) {
          inspectedTouchId = id;
          const rect = btn.getBoundingClientRect();
          showTooltip(id, rect.left + rect.width / 2, rect.top);
          return;
        }
        clearTouchInspect();
      }
      onNodeClick(id);
    });

    nodesEl.appendChild(btn);
    nodeButtons.set(id, btn);
  }
}

async function loadModeData(targetMode) {
  if (cache[targetMode]) return cache[targetMode];
  const [treeRes, perksRes] = await Promise.all([
    fetch(`./data/${targetMode}-tree.json`),
    fetch(`./data/${targetMode}-perks.json`),
  ]);
  if (!treeRes.ok) throw new Error(`${targetMode}-tree.json HTTP ${treeRes.status}`);
  const tree = await treeRes.json();
  const perks = perksRes.ok ? await perksRes.json() : {};
  cache[targetMode] = { tree, perks };
  return cache[targetMode];
}

async function switchMode(targetMode, skipStartPrompt = false) {
  if (targetMode !== "legacy" && targetMode !== "fc") return;
  const { tree, perks } = await loadModeData(targetMode);

  state.mode = targetMode;
  state.nodes = tree.nodes || {};
  state.edges = tree.edges || [];
  state.perks = perks;
  if (tree.maxPoints) state.fcMaxPoints = tree.maxPoints;
  if (tree.combatMaxPoints) state.combatMaxPoints = tree.combatMaxPoints;
  if (tree.startPerks) state.fcStartPerks = tree.startPerks;

  state.adj = {};
  for (const id of Object.keys(state.nodes)) state.adj[id] = [];
  for (const [a, b] of state.edges) {
    if (state.adj[a] && state.adj[b]) {
      state.adj[a].push(b);
      state.adj[b].push(a);
    }
  }

  state.rootId = null;
  state.startClass = "";
  state.startPerk = "";
  state.selected.clear();
  state.combatSelected.clear();
  masteryOrder.length = 0;

  wikiDrawer.hidden = true;
  hideTooltip();
  btnCombat.hidden = targetMode !== "fc";
  syncFilterButtons();
  renderTree();
  fitCamera();
  refreshVisuals();

  if (!skipStartPrompt) {
    openStartModal();
  }
}

function saveAutosave() {
  try {
    if (!state.rootId) {
      localStorage.removeItem(AUTOSAVE_KEY);
      return;
    }
    localStorage.setItem(AUTOSAVE_KEY, exportBuild());
  } catch {}
}

async function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return false;
    await importBuild(raw);
    return Boolean(state.rootId);
  } catch {
    localStorage.removeItem(AUTOSAVE_KEY);
    return false;
  }
}

const pointers = new Map();
let lastPinchDist = null;

function endPointer(e) {
  const wasTouch = e.pointerType === "touch";
  pointers.delete(e.pointerId);
  if (pointers.size < 2) lastPinchDist = null;
  if (pointers.size === 0) viewport.classList.remove("dragging");

  if (!wasTouch || touchDragged || !touchDownOrigin) {
    touchDownOrigin = null;
    return;
  }
  touchDownOrigin = null;
  const now = performance.now();
  tapCount = now - lastTapAt <= quadTapMs ? tapCount + 1 : 1;
  lastTapAt = now;

  if (tapCount >= 4) {
    tapCount = 0;
    lastTapAt = 0;
    toggleCinematicMode("touch");
  }
}

viewport.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".node")) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  viewport.classList.add("dragging");
  viewport.setPointerCapture(e.pointerId);
  clearTouchInspect();

  if (e.pointerType === "touch" && pointers.size === 1) {
    touchDownOrigin = { x: e.clientX, y: e.clientY };
    touchDragged = false;
  } else {
    touchDownOrigin = null;
    touchDragged = true;
    tapCount = 0;
  }
});

viewport.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size !== 1) {
    touchDragged = true;
    tapCount = 0;
  } else if (
    touchDownOrigin &&
    Math.hypot(e.clientX - touchDownOrigin.x, e.clientY - touchDownOrigin.y) > tapDriftPx
  ) {
    touchDragged = true;
  }

  if (pointers.size === 1) {
    state.cam.x += dx;
    state.cam.y += dy;
    applyCamera();
  } else if (pointers.size === 2) {
    const [p1, p2] = [...pointers.values()];
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (lastPinchDist) zoomAt((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, dist / lastPinchDist);
    lastPinchDist = dist;
  }
});

viewport.addEventListener("pointerup", endPointer);
viewport.addEventListener("pointercancel", endPointer);

viewport.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12);
  },
  { passive: false }
);

document.getElementById("modal-close").addEventListener("click", () => {
  modalEl.hidden = true;
  clearTouchInspect();
});
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) {
    modalEl.hidden = true;
    clearTouchInspect();
  }
});
document.getElementById("wiki-close").addEventListener("click", () => {
  wikiDrawer.hidden = true;
});

document.getElementById("btn-settings").addEventListener("click", openSettingsModal);
document.getElementById("btn-build").addEventListener("click", openBuildModal);
document.getElementById("btn-stats").addEventListener("click", openStatsModal);
document.getElementById("btn-respec").addEventListener("click", respecBuild);
btnCombat.addEventListener("click", openCombatModal);

document.getElementById("btn-filter").addEventListener("click", () => {
  filterPop.hidden = !filterPop.hidden;
  if (!filterPop.hidden) filterInput.focus();
});
filterInput.addEventListener("input", () => refreshVisuals());

ttWiki.addEventListener("click", (e) => {
  e.stopPropagation();
  const targetId = inspectedTouchId || hoveredTargetId;
  if (targetId) {
    openWikiDrawer(targetId);
    clearTouchInspect();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea")) return;
  const k = e.key.toLowerCase();
  const step = 45;
  if (k === "r") fitCamera();
  if (k === "w" || e.key === "ArrowUp") { state.cam.y += step; applyCamera(); }
  if (k === "s" || e.key === "ArrowDown") { state.cam.y -= step; applyCamera(); }
  if (k === "a" || e.key === "ArrowLeft") { state.cam.x += step; applyCamera(); }
  if (k === "d" || e.key === "ArrowRight") { state.cam.x -= step; applyCamera(); }
  if (e.key === "+" || e.key === "=") zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1.15);
  if (e.key === "-") zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1 / 1.15);
  if (e.key === "F2" || k === "x") {
    e.preventDefault();
    toggleCinematicMode("mouse");
  }
  if (k === "t" && hoveredTargetId) {
    openWikiDrawer(hoveredTargetId);
  }
});

document.getElementById("btn-zoom-in").addEventListener("click", () => {
  zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1.15);
});
document.getElementById("btn-zoom-out").addEventListener("click", () => {
  zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1 / 1.15);
});
document.getElementById("btn-community").addEventListener("click", () => openCommunityModal("browse"));
resetBtn?.addEventListener("click", fitCamera);
window.epBuilder = { exportBuild, importBuild, switchMode, state, refreshVisuals };

modalTitle.addEventListener("click", () => {
  if (modalTitle.textContent !== "Community Builds") return;
  const now = performance.now();
  titleTapCount = now - lastTitleTap < 600 ? titleTapCount + 1 : 1;
  lastTitleTap = now;
  if (titleTapCount >= 5) {
    titleTapCount = 0;
    openAdminModal();
  }
});

async function init() {
  const openAdmin = location.hash === "#admin";
  if (await loadShareHash()) {
    if (openAdmin) openAdminModal();
    return;
  }
  if (await loadAutosave()) {
    if (openAdmin) openAdminModal();
    return;
  }
  await switchMode("legacy", openAdmin);
  if (openAdmin) openAdminModal();
}

init().catch((err) => {
  console.error(err);
  if (statusEl) statusEl.textContent = err.message;
});
