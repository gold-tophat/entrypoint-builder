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
const ttCantTake = document.getElementById("tt-canttake");
const ttNoPerk = document.getElementById("tt-noperk");
const modalEl = document.getElementById("modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const pointsReadout = document.getElementById("points-readout");
const topHudEl = document.getElementById("hud");
const bottomHudEl = document.getElementById("bottom-hud");
const filterPop = document.getElementById("filter-pop");
const filterInput = document.getElementById("filter-input");
const filterCount = document.getElementById("filter-count");
const cinematicNotice = document.getElementById("cinematic-notice");
const filterCats = new Set();

let inspectedTouchId = null;
let lastPointerType = "mouse";

function clearTouchInspect() {
  inspectedTouchId = null;
  hideTooltip();
}

const STAGE_W = 1200;
const STAGE_H = 1200;
const MIN_SCALE = 0.35;
const MAX_SCALE = 3.5;

const QUAD_TAP_MS = 650;
const TAP_DRIFT_PX = 18;

const AUTOSAVE_KEY = "ep-builder:legacy:autosave:v1";
const SHARE_ORIGIN = "https://epshare.epbuilder.workers.dev/";

let tapCount = 0;
let lastTapAt = 0;
let touchDownOrigin = null;
let touchDragged = false;

const MINOR_TEMPLATES = {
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

const STARTING_CLASSES = ["Thief", "Hacker", "Mercenary", "Engineer"];

const CLASS_MAP = {
  "Thief+Engineer": "Breacher",
  "Mercenary+Engineer": "Juggernaut",
  "Thief+Hacker": "Infiltrator",
  "Mercenary+Hacker": "Specialist",
  "Mercenary+Thief": "Commando",
  "Hacker+Engineer": "Technician",
};

const COLOR = {
  unlocked: "rgb(255, 255, 255)",
  available: "rgb(175, 175, 202)",
  locked: "rgb(74, 74, 74)",
  filterMatch: "rgb(16, 106, 191)",
  filterDim: "rgb(163, 162, 165)",
  edgeActive: "rgb(135, 135, 135)",
  edgeInactive: "rgb(92, 73, 97)",
};

const isWeaponMastery = (node) =>
  Boolean(node && (node.category === "mastery" || node.category === "weapon"));

const masteryOrder = [];

const state = {
  nodes: {},
  edges: [],
  perks: {},
  adj: {},
  startClass: "",
  rootId: null,
  legends: false,
  cares: false,
  selected: new Set(),
  cam: { x: 0, y: 0, scale: 1 },
};

const nodeButtons = new Map();
const edgeLines = [];

const iconUrl = (perkName) =>
  `./assets/icons/${encodeURIComponent(perkName)}.png`;

const maxPoints = () => (state.legends ? 99 : 74);

function encodeShareCode(jsonStr) {
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function loadShareHash() {
  if (!location.hash.startsWith("#code=")) return false;
  try {
    let b64 = decodeURIComponent(location.hash.slice(6))
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    importBuild(new TextDecoder().decode(bytes));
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
  const scale = Math.min(vw / STAGE_W, vh / STAGE_H) * 0.94;
  state.cam.scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
  state.cam.x = (vw - STAGE_W * state.cam.scale) / 2;
  state.cam.y = (vh - STAGE_H * state.cam.scale) / 2;
  applyCamera();
}

function zoomAt(clientX, clientY, factor) {
  const rect = viewport.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;

  const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, state.cam.scale * factor));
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

function getBuildStats() {
  let points = 0;
  let weapons = 0;
  let hasCombatMastery = false;
  const classes = [];

  for (const id of state.selected) {
    const node = state.nodes[id];
    if (!node) continue;
    if (id !== state.rootId) points += 1;
    if (node.category === "mastery" || node.category === "weapon") weapons += 1;
    if (node.perk === "Combat Mastery") hasCombatMastery = true;
    if (node.nodeType === "class") classes.push(innerClassName(node));
  }

  let classTitle = "Click a starting class";
  if (classes.length === 1) {
    classTitle = classes[0];
  } else if (classes.length >= 2) {
    const [a, b] = classes;
    classTitle = CLASS_MAP[`${a}+${b}`] || CLASS_MAP[`${b}+${a}`] || `${a} / ${b}`;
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

  if (left + rect.width + pad > window.innerWidth) {
    left = clientX - rect.width - 14;
  }
  if (top + rect.height + pad > window.innerHeight) {
    top = clientY - rect.height - 14;
  }

  tooltipEl.style.left = `${Math.max(pad, left)}px`;
  tooltipEl.style.top = `${Math.max(pad, top)}px`;
}

function showTooltip(id, clientX, clientY) {
  const node = state.nodes[id];
  const info = node && state.perks?.[node.category]?.[node.perk];
  if (!info) {
    tooltipEl.hidden = true;
    return;
  }

  const stats = getBuildStats();
  const isSel = state.selected.has(id);
  const isClass = node.nodeType === "class";

  ttName.textContent = node.perk;
  ttDesc.textContent = Array.isArray(info.desc) ? info.desc.join("\n") : "";
  ttAffects.textContent =
    Array.isArray(info.affects) && info.affects.length
      ? `Affects: ${info.affects.join(", ")}`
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
  if (removeId === state.rootId) return false;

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
        for (let n = Math.min(a, b); n <= Math.max(a, b); n++) {
          out.add(`node_${n}`);
        }
      }
    } else if (typeof item === "number") {
      out.add(`node_${item}`);
    }
  }
  return out;
}

function exportBuild() {
  return JSON.stringify({
    ver: 1,
    mode: "legacy",
    startClass: state.startClass,
    legends: state.legends,
    cares: state.cares,
    sel: compressRanges(state.selected),
  });
}

function importBuild(raw) {
  const data = JSON.parse(raw);
  const rootId = findRootByInner(data.startClass);
  if (!rootId) throw new Error(`Unknown startClass: ${data.startClass}`);

  const nextSelected = new Set([rootId]);
  for (const id of expandRanges(data.sel)) {
    if (state.nodes[id]) nextSelected.add(id);
  }

  const cares = Boolean(data.cares);
  const legends = Boolean(data.legends);

  if (!cares) {
    const spent = nextSelected.size - 1;
    const cap = legends ? 99 : 74;
    if (spent > cap) {
      throw new Error(`Build exceeds cap (${spent}/${cap} pts)`);
    }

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
        if (node.category === "mastery" || node.category === "weapon") {
          weapons += 1;
        }
      }

      for (const nxt of state.adj[curr] || []) {
        if (nextSelected.has(nxt) && !visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    const orphans = nextSelected.size - visited.size;
    if (orphans > 0) {
      throw new Error(`${orphans} disconnected (orphan) node(s)`);
    }
    if (classes > 2) {
      throw new Error("Cannot have more than 2 base classes");
    }
    if (weapons > (hasMercenary ? 2 : 1)) {
      throw new Error("Weapon Mastery limit exceeded");
    }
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

  for (const [id, btn] of nodeButtons) {
    const node = state.nodes[id];
    const isSel = state.selected.has(id);
    const isAvail =
      available.has(id) || (!state.rootId && node.nodeType === "class");
  
    btn.style.outline = "none";
    btn.style.filter = "none";
    btn.style.background = "#1c1d21";
  
    const img = btn.querySelector("img");
    if (!img) continue;
  
    const match = nodeMatchesFilter(node);
        if (match === true) {
          btn.style.boxShadow = `0 0 0 3px ${COLOR.filterMatch}`;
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
    lineEl.style.stroke = active ? COLOR.edgeActive : COLOR.edgeInactive;
    lineEl.style.strokeWidth = active ? "3.2" : "2.2";
  }

  const stats = getBuildStats();
  const ptsText = state.cares
    ? `${stats.points} pts (:3)`
    : `${stats.points}/${maxPoints()} pts`;
  if (statusEl) {
    statusEl.textContent = note
      ? `${stats.classTitle} | ${ptsText} — ${note}`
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
  refreshVisuals();
  clearTouchInspect();
}

function setStartingClass(inner) {
  const rootId = findRootByInner(inner);
  if (!rootId) {
    refreshVisuals(`Unknown class: ${inner}`);
    clearTouchInspect()
    return;
  }

  state.rootId = rootId;
  state.startClass = inner;
  state.selected = new Set([rootId]);
  masteryOrder.length = 0;
  refreshVisuals();
  clearTouchInspect()
}

function openStartClassModal() {
  modalTitle.textContent = "Starting Class";
  modalBody.innerHTML = "";

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "1fr 1fr";
  grid.style.gap = "8px";

  for (const name of STARTING_CLASSES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hud-btn";
    btn.textContent = name;
    if (state.startClass === name) {
      btn.style.background = "rgb(16, 106, 191)";
    }
    btn.addEventListener("click", () => {
      if (state.startClass !== name || !state.rootId) {
        setStartingClass(name);
      }
      modalEl.hidden = true;
    });
    grid.appendChild(btn);
  }

  modalBody.appendChild(grid);
  modalEl.hidden = false;
}

function syncMasteryOrder() {
  for (let i = masteryOrder.length - 1; i >= 0; i--) {
    if (!state.selected.has(masteryOrder[i])) masteryOrder.splice(i, 1);
  }
  for (const id of state.selected) {
    if (isWeaponMastery(state.nodes[id]) && !masteryOrder.includes(id)) {
      masteryOrder.push(id);
    }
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

function nodeMatchesFilter(node) {
  const terms = filterInput.value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (!terms.length && !filterCats.size) return null;

  const perk = (node.perk || "").toLowerCase();
  const cat = (node.category || "").toLowerCase();
  const info = state.perks?.[node.category]?.[node.perk];
  const affects = Array.isArray(info?.affects)
    ? info.affects.join(" ").toLowerCase()
    : "";

  let catHit = true;
  if (filterCats.size > 0) {
    catHit =
      (filterCats.has("weapon") && (cat === "weapon" || cat === "mastery")) ||
      (filterCats.has("class") && (node.nodeType === "class" || cat === "class")) ||
      (filterCats.has("unique") && (cat === "unique" || cat === "major"));
  }

  const termHit =
    terms.length === 0 ||
    terms.some((t) => perk.includes(t) || affects.includes(t));

  return catHit && termHit;
}

function openSettingsModal() {
  modalTitle.textContent = "Settings";
  modalBody.innerHTML = "";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.className = "hud-btn";
  startBtn.textContent = `Starting Class: ${state.startClass || "None"}`;
  startBtn.addEventListener("click", openStartClassModal);

  const legendsBtn = document.createElement("button");
  legendsBtn.type = "button";
  legendsBtn.className = "hud-btn";
  const syncLegends = () => {
    legendsBtn.textContent = `Legends Gamepass: ${state.legends ? "Yes" : "No"}`;
  };
  syncLegends();

  let armed = false;
  legendsBtn.addEventListener("click", () => {
    const stats = getBuildStats();
    const needsWarn = state.legends && !state.cares && stats.points > 74;
    if (!needsWarn || armed) {
      armed = false;
      state.legends = !state.legends;
      if (!state.cares && getBuildStats().points > maxPoints()) respecBuild();
      syncLegends();
      refreshVisuals();
    } else {
      armed = true;
      legendsBtn.textContent = "Clears build over 74 pts — click again";
      setTimeout(() => {
        if (armed) {
          armed = false;
          syncLegends();
        }
      }, 2500);
    }
  });

  const caresBtn = document.createElement("button");
  caresBtn.type = "button";
  caresBtn.className = "hud-btn";
  const syncCares = () => {
    caresBtn.textContent = state.cares ? "I don't care" : "I care";
  };
  syncCares();
  caresBtn.addEventListener("click", () => {
    state.cares = !state.cares;
    syncCares();
    refreshVisuals();
  });

  modalBody.append(startBtn, legendsBtn, caresBtn);
  modalEl.hidden = false;
}

function openBuildModal() {
  modalTitle.textContent = "Build Code";
  modalBody.innerHTML = "";

  const box = document.createElement("textarea");
  box.placeholder = "Paste JSON build code here...";
  const msg = document.createElement("div");
  msg.id = "modal-msg";

  const expBtn = document.createElement("button");
  expBtn.type = "button";
  expBtn.className = "hud-btn";
  expBtn.textContent = "Export";
  expBtn.addEventListener("click", () => {
    box.value = exportBuild();
    box.focus();
    box.select();
    msg.textContent = "";
  });

  const impBtn = document.createElement("button");
  impBtn.type = "button";
  impBtn.className = "hud-btn";
  impBtn.textContent = "Import";
  impBtn.addEventListener("click", () => {
    try {
      importBuild(box.value);
      modalEl.hidden = true;
    } catch (err) {
      msg.textContent = err.message;
    }
  });

   const linkBtn = document.createElement("button");
  linkBtn.type = "button";
  linkBtn.className = "hud-btn";
  linkBtn.textContent = "Copy Link";
  linkBtn.addEventListener("click", async () => {
    if (!state.rootId) {
      msg.textContent = "Pick a starting class first.";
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

  modalBody.append(box, expBtn, impBtn, linkBtn, msg);
  modalEl.hidden = false;
}

function onNodeClick(id) {
  const node = state.nodes[id];
  if (!node) return;

  if (!state.rootId) {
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
      node.nodeType === "class" && innerClassName(node) === "Mercenary";

    if (id === state.rootId) {
      state.rootId = null;
      state.startClass = "";
    }

    state.selected.delete(id);
    syncMasteryOrder();

    if (!state.cares && removingMerc) {
      while (masteryOrder.length > 1) {
        const newestMastery = masteryOrder.pop();
        state.selected.delete(newestMastery);
      }
      pruneOrphans();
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

  for (const stepId of path) state.selected.add(stepId);
  syncMasteryOrder();
  refreshVisuals();
}

function saveAutosave() {
  try {
    if (!state.rootId) {
      localStorage.removeItem(AUTOSAVE_KEY);
      return;
    }
    localStorage.setItem(AUTOSAVE_KEY, exportBuild());
  } catch {
  }
}

function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return false;
    importBuild(raw);
    return Boolean(state.rootId);
  } catch {
    localStorage.removeItem(AUTOSAVE_KEY);
    return false;
  }
}

function renderTree() {
  const ns = "http://www.w3.org/2000/svg";
  const canHover = window.matchMedia("(hover: hover)").matches;

  edgesSvg.setAttribute("viewBox", `0 0 ${STAGE_W} ${STAGE_H}`);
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
    line.setAttribute("x1", String(na.x * STAGE_W));
    line.setAttribute("y1", String(na.y * STAGE_H));
    line.setAttribute("x2", String(nb.x * STAGE_W));
    line.setAttribute("y2", String(nb.y * STAGE_H));
    edgesSvg.appendChild(line);
    edgeLines.push({ a, b, el: line });
  }

  for (const [id, node] of Object.entries(state.nodes)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "node";
    btn.style.left = `${node.x * 100}%`;
    btn.style.top = `${node.y * 100}%`;

    const diameter = Math.round(node.h * STAGE_H);
    btn.style.width = `${diameter}px`;
    btn.style.height = `${diameter}px`;
    btn.style.aspectRatio = "1 / 1";

    if (node.perk) {
      const img = document.createElement("img");
      img.src = iconUrl(node.perk);
      img.alt = node.perk;
      img.draggable = false;
      btn.appendChild(img);
    }

    btn.addEventListener("pointerdown", (e) => {
      lastPointerType = e.pointerType || "mouse";
    });
    btn.addEventListener("pointerenter", (e) => {
      if (canHover && e.pointerType === "mouse") {
        showTooltip(id, e.clientX, e.clientY);
      }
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
  tapCount = now - lastTapAt <= QUAD_TAP_MS ? tapCount + 1 : 1;
  lastTapAt = now;

  if (tapCount >= 4) {
    tapCount = 0;
    lastTapAt = 0;
    toggleCinematicMode("touch");
  }
}

const pointers = new Map();
let lastPinchDist = null;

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
    Math.hypot(e.clientX - touchDownOrigin.x, e.clientY - touchDownOrigin.y) > TAP_DRIFT_PX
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
    if (lastPinchDist) {
      zoomAt((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, dist / lastPinchDist);
    }
    lastPinchDist = dist;
  }
});

function buildStatisticsText() {
  if (!state.rootId) return "No starting class selected.";

  const minorCounts = new Map();
  const majors = new Set();

  for (const id of state.selected) {
    const node = state.nodes[id];
    if (!node || !node.perk || node.nodeType === "class") continue;
    if (node.category === "minor" || state.perks?.minor?.[node.perk]) {
      minorCounts.set(node.perk, (minorCounts.get(node.perk) || 0) + 1);
    } else {
      majors.add(node.perk);
    }
  }

  const stats = getBuildStats();
  const lines = [
    `Class: ${stats.classTitle} | Level ${stats.points + 1} (${stats.points}/${maxPoints()} pts)`,
    "",
  ];

  const sortedMajors = [...majors].sort();
  if (sortedMajors.length) {
    lines.push("— Major Perks & Masteries —");
    for (const perk of sortedMajors) lines.push(`• ${perk}`);
    lines.push("");
  }

  const sortedMinors = [...minorCounts.keys()].sort();
  if (sortedMinors.length) {
    lines.push("— Stacked Bonuses —");
    for (const perk of sortedMinors) {
      const count = minorCounts.get(perk);
      const info = state.perks?.minor?.[perk];
      const fmt = MINOR_TEMPLATES[perk];
      if (info && fmt) {
        const v1 = count * (info.per || 0);
        const v2 = count * (info.per2 || 0);
        lines.push(`${count}x ${perk} - ${fmt(v1, v2)}`);
      } else {
        lines.push(`${count}x ${perk}`);
      }
    }
  }

  return lines.join("\n");
}

function openStatsModal() {
  modalTitle.textContent = "Statistics";
  modalBody.innerHTML = "";

  const box = document.createElement("textarea");
  box.readOnly = true;
  box.style.minHeight = "280px";
  box.value = buildStatisticsText();

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "hud-btn";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(box.value);
      copyBtn.textContent = "Copied";
    } catch {
      box.select();
    }
  });

  modalBody.append(box, copyBtn);
  modalEl.hidden = false;
}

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
});
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) modalEl.hidden = true;
});

document.getElementById("btn-settings").addEventListener("click", openSettingsModal);
document.getElementById("btn-build").addEventListener("click", openBuildModal);
document.getElementById("btn-respec").addEventListener("click", respecBuild);

document.getElementById("btn-filter").addEventListener("click", () => {
  filterPop.hidden = !filterPop.hidden;
  if (!filterPop.hidden) filterInput.focus();
});

filterInput.addEventListener("input", () => refreshVisuals());

for (const btn of document.querySelectorAll(".filter-cat")) {
  btn.addEventListener("click", () => {
    const cat = btn.dataset.cat;
    if (filterCats.has(cat)) filterCats.delete(cat);
    else filterCats.add(cat);
    btn.classList.toggle("active", filterCats.has(cat));
    refreshVisuals();
  });
}

document.getElementById("filter-clear").addEventListener("click", () => {
  filterInput.value = "";
  filterCats.clear();
  for (const btn of document.querySelectorAll(".filter-cat")) {
    btn.classList.remove("active");
  }
  refreshVisuals();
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
});

document.getElementById("btn-stats").addEventListener("click", openStatsModal);

document.getElementById("btn-zoom-in").addEventListener("click", () => {
  zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1.15);
});
document.getElementById("btn-zoom-out").addEventListener("click", () => {
  zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, 1 / 1.15);
});

resetBtn?.addEventListener("click", fitCamera);

window.epBuilder = { exportBuild, importBuild, state, refreshVisuals };

async function init() {
  const [treeRes, perksRes] = await Promise.all([
    fetch("./data/legacy-tree.json"),
    fetch("./data/legacy-perks.json"),
  ]);

  if (!treeRes.ok) throw new Error(`legacy-tree.json HTTP ${treeRes.status}`);
  const tree = await treeRes.json();

  state.nodes = tree.nodes || {};
  state.edges = tree.edges || [];
  state.perks = perksRes.ok ? await perksRes.json() : {};

  state.adj = {};
  for (const id of Object.keys(state.nodes)) state.adj[id] = [];
  for (const [a, b] of state.edges) {
    if (state.adj[a] && state.adj[b]) {
      state.adj[a].push(b);
      state.adj[b].push(a);
    }
  }

  renderTree();
  fitCamera();
  if (!loadShareHash() && !loadAutosave()) {
    refreshVisuals();
    openStartClassModal();
  }
}

init().catch((err) => {
  console.error(err);
  if (statusEl) statusEl.textContent = err.message;
});

