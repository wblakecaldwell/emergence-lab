import { initShell } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

// CSS standard physical centimeter in CSS pixels (96px / 2.54cm)
const PX_PER_CM = 96 / 2.54;
const HEAD_ANGLE = (26 * Math.PI) / 180; // Sleek 3-line arrowhead barb angle

let W = 0, H = 0, dpr = 1;

// Configurable parameters
let arrowLenCm = 0.6;
let headLenCm = 0.2;
let minLenRatio = 0.5;
let clearanceCm = 0.1;
let clearancePx = clearanceCm * PX_PER_CM;
let minAngleDeg = 30;
let maxAngleDeg = 75;
let requireOutward = false;
let ratePerSec = 10;
let paperMode = false;

// Chaos parameters (0 = Off for intervals)
let decayIntervalSec = 5;
let decayDurationSec = 2;
let spawnIntervalSec = 8;

// Simulation state (supports multiple balls sharing collision & thermal space)
let balls = [];       // { id, originX, originY, openSlots, exhausted, seedIndices }
let arrows = [];      // Shared across all balls
let segments = [];    // All drawn segments: { x1, y1, x2, y2, arrowIdx, isShaft }
let spatialGrid = new Map();
let arrowGrid = new Map(); // Midpoint spatial hash for fast neighbor/insulation queries
const CELL_SIZE = 32;
let nextBallTurn = 0;
let accumulator = 0;
let decayTimerSec = 0;
let spawnTimerSec = 0;
let lastTime = 0;
let zoom = 1.0;
let targetZoom = 1.0;

// Elastic drag / jiggle pointer state
let dragging = false;
let dragWorldX = 0;
let dragWorldY = 0;
let lastDragWorldX = 0;
let lastDragWorldY = 0;

function screenToWorld(sx, sy) {
  const cx = W * 0.5;
  const cy = H * 0.5;
  return {
    x: cx + (sx - cx) / zoom,
    y: cy + (sy - cy) / zoom,
  };
}

// --- Exact 2D Segment-to-Segment Distance (returns 0 on intersection) ---
function orient(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const o1 = orient(ax, ay, bx, by, cx, cy);
  const o2 = orient(ax, ay, bx, by, dx, dy);
  const o3 = orient(cx, cy, dx, dy, ax, ay);
  const o4 = orient(cx, cy, dx, dy, bx, by);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
      ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) {
    return true;
  }
  return false;
}

function pointToSegDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return (px - ax) ** 2 + (py - ay) ** 2;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return (px - projX) ** 2 + (py - projY) ** 2;
}

function segmentDist2(ax, ay, bx, by, cx, cy, dx, dy) {
  if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
  return Math.min(
    pointToSegDist2(ax, ay, cx, cy, dx, dy),
    pointToSegDist2(bx, by, cx, cy, dx, dy),
    pointToSegDist2(cx, cy, ax, ay, bx, by),
    pointToSegDist2(dx, dy, ax, ay, bx, by)
  );
}

// --- Spatial Hash Grids ---
function cellKey(cx, cy) {
  return `${cx},${cy}`;
}

function addSegmentToGrid(segIdx) {
  const s = segments[segIdx];
  const minX = Math.floor((Math.min(s.x1, s.x2) - clearancePx) / CELL_SIZE);
  const maxX = Math.floor((Math.max(s.x1, s.x2) + clearancePx) / CELL_SIZE);
  const minY = Math.floor((Math.min(s.y1, s.y2) - clearancePx) / CELL_SIZE);
  const maxY = Math.floor((Math.max(s.y1, s.y2) + clearancePx) / CELL_SIZE);
  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      const k = cellKey(cx, cy);
      let bucket = spatialGrid.get(k);
      if (!bucket) {
        bucket = [];
        spatialGrid.set(k, bucket);
      }
      bucket.push(segIdx);
    }
  }
}

function isSegmentClear(x1, y1, x2, y2, ignoreSet = null, parentArrowIdx = -1) {
  const minX = Math.floor((Math.min(x1, x2) - clearancePx) / CELL_SIZE);
  const maxX = Math.floor((Math.max(x1, x2) + clearancePx) / CELL_SIZE);
  const minY = Math.floor((Math.min(y1, y2) - clearancePx) / CELL_SIZE);
  const maxY = Math.floor((Math.max(y1, y2) + clearancePx) / CELL_SIZE);
  const minD2 = clearancePx * clearancePx;
  const parentHeadD2 = Math.min(minD2, 1.8 * 1.8);
  const checked = new Set();

  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      const bucket = spatialGrid.get(cellKey(cx, cy));
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const idx = bucket[i];
        if (checked.has(idx)) continue;
        checked.add(idx);
        const s = segments[idx];
        if (ignoreSet && s.isShaft && ignoreSet.has(s.arrowIdx)) continue;
        const limit2 = (!s.isShaft && s.arrowIdx === parentArrowIdx) ? parentHeadD2 : minD2;
        if (segmentDist2(x1, y1, x2, y2, s.x1, s.y1, s.x2, s.y2) < limit2) {
          return false;
        }
      }
    }
  }
  return true;
}

function addArrowToMidpointGrid(arrowIdx) {
  const a = arrows[arrowIdx];
  const cx = Math.floor(a.mx / CELL_SIZE);
  const cy = Math.floor(a.my / CELL_SIZE);
  const k = cellKey(cx, cy);
  let bucket = arrowGrid.get(k);
  if (!bucket) {
    bucket = [];
    arrowGrid.set(k, bucket);
  }
  bucket.push(arrowIdx);
}

function getNearbyArrows(mx, my, radius) {
  const minX = Math.floor((mx - radius) / CELL_SIZE);
  const maxX = Math.floor((mx + radius) / CELL_SIZE);
  const minY = Math.floor((my - radius) / CELL_SIZE);
  const maxY = Math.floor((my + radius) / CELL_SIZE);
  const r2 = radius * radius;
  const out = [];
  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      const bucket = arrowGrid.get(cellKey(cx, cy));
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const idx = bucket[i];
        const a = arrows[idx];
        const dx = a.mx - mx;
        const dy = a.my - my;
        if (dx * dx + dy * dy <= r2) out.push(idx);
      }
    }
  }
  return out;
}

// Build the 3 line segments for an arrow at (x1, y1) along angle, with shaft len and fixed headLen
function makeArrowGeometry(x1, y1, angle, len, headLen) {
  const x2 = x1 + Math.cos(angle) * len;
  const y2 = y1 + Math.sin(angle) * len;
  const aL = angle + Math.PI - HEAD_ANGLE;
  const aR = angle + Math.PI + HEAD_ANGLE;
  const lx = x2 + Math.cos(aL) * headLen;
  const ly = y2 + Math.sin(aL) * headLen;
  const rx = x2 + Math.cos(aR) * headLen;
  const ry = y2 + Math.sin(aR) * headLen;
  return {
    x1, y1, x2, y2, angle, len, headLen,
    lx, ly, rx, ry,
    mx: (x1 + x2) * 0.5,
    my: (y1 + y2) * 0.5,
    segs: [
      { x1, y1, x2, y2 },
      { x1: x2, y1: y2, x2: lx, y2: ly },
      { x1: x2, y1: y2, x2: rx, y2: ry },
    ],
  };
}

function checkEdgeZoom(g) {
  const pad = 26;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const pts = [
    [g.x2, g.y2],
    [g.lx, g.ly],
    [g.rx, g.ry],
  ];
  for (let i = 0; i < pts.length; i++) {
    const sx = cx + (pts[i][0] - cx) * targetZoom;
    const sy = cy + (pts[i][1] - cy) * targetZoom;
    if (sx < pad || sx > W - pad || sy < pad || sy > H - pad) {
      targetZoom = Math.max(0.08, targetZoom * 0.75);
      return;
    }
  }
}

function isArrowClear(g, parentArrowIdx, rootIgnoreSet) {
  const shaft = g.segs[0];
  if (!isSegmentClear(shaft.x1, shaft.y1, shaft.x2, shaft.y2, rootIgnoreSet, parentArrowIdx)) return false;

  for (let i = 1; i < 3; i++) {
    const s = g.segs[i];
    if (!isSegmentClear(s.x1, s.y1, s.x2, s.y2, null, -1)) return false;
  }
  return true;
}

// Compute onion-layer insulation depth from the exposed cold outer boundary via BFS
function recomputeTemperatures() {
  const n = arrows.length;
  if (n === 0) return;

  const baseLen = arrowLenCm * PX_PER_CM;
  const shieldRadius = baseLen * 2.15;
  const layer = new Int16Array(n);
  layer.fill(-1);
  const queue = [];

  const maxDistByBall = new Float32Array(balls.length);
  maxDistByBall.fill(1);
  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    const b = balls[a.ballId];
    const d = Math.hypot(a.mx - b.originX, a.my - b.originY);
    if (d > maxDistByBall[a.ballId]) maxDistByBall[a.ballId] = d;
  }

  // An arrow is on the cold outer layer (layer = 0) if it has a wide angular gap (>= 125°)
  const GAP_THRESHOLD = (125 * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    const nearby = getNearbyArrows(a.mx, a.my, shieldRadius);
    if (nearby.length < 4) {
      layer[i] = 0;
      queue.push(i);
      continue;
    }

    const angles = [];
    for (let k = 0; k < nearby.length; k++) {
      const j = nearby[k];
      if (j === i) continue;
      angles.push(Math.atan2(arrows[j].my - a.my, arrows[j].mx - a.mx));
    }
    angles.sort((u, v) => u - v);

    let maxGap = 0;
    for (let k = 0; k < angles.length; k++) {
      const next = k + 1 < angles.length ? angles[k + 1] : angles[0] + Math.PI * 2;
      const gap = next - angles[k];
      if (gap > maxGap) maxGap = gap;
    }

    if (maxGap >= GAP_THRESHOLD) {
      layer[i] = 0;
      queue.push(i);
    }
  }

  // Multi-source BFS inward from all cold outer-layer arrows
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const nextL = layer[cur] + 1;
    const nbs = arrows[cur].neighbors;
    for (let k = 0; k < nbs.length; k++) {
      const nb = nbs[k];
      if (layer[nb] === -1) {
        layer[nb] = nextL;
        queue.push(nb);
      }
    }
  }

  // Absolute thermal mass scale: ~10 shells of surrounding arrows to reach glowing orange
  const FULL_INSULATION_LAYERS = 10;
  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    const l = layer[i] < 0 ? 0 : layer[i];
    if (l === 0) {
      a.targetTemp = 0;
    } else {
      const b = balls[a.ballId];
      const insulation = Math.min(1, l / FULL_INSULATION_LAYERS);
      const distNorm = Math.hypot(a.mx - b.originX, a.my - b.originY) / maxDistByBall[a.ballId];
      const centerWarmth = Math.max(0, 1 - distNorm);
      a.targetTemp = Math.min(1, insulation * (0.86 + 0.14 * centerWarmth));
    }
  }
}

// Thermal color ramp: Dark Blue (cold) -> Deep Crimson -> Vivid Red -> Bright Orange (hot)
const TEMP_STOPS = [
  { t: 0.00, r: 30,  g: 64,  b: 175 },
  { t: 0.28, r: 124, g: 34,  b: 102 },
  { t: 0.56, r: 226, g: 38,  b: 46  },
  { t: 0.82, r: 249, g: 115, b: 22  },
  { t: 1.00, r: 255, g: 178, b: 56  },
];

function tempToRGB(t, isPaper) {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  for (let i = 0; i < TEMP_STOPS.length - 1; i++) {
    const a = TEMP_STOPS[i];
    const b = TEMP_STOPS[i + 1];
    if (clamped <= b.t) {
      const u = (clamped - a.t) / (b.t - a.t);
      let r = a.r + (b.r - a.r) * u;
      let g = a.g + (b.g - a.g) * u;
      let bl = a.b + (b.b - a.b) * u;
      if (isPaper) {
        r *= 0.86;
        g *= 0.82;
        bl *= 0.88;
      }
      return [r, g, bl];
    }
  }
  return [255, 178, 56];
}

function tempToColor(t, isPaper, whiteMix = 0, alpha = 1) {
  const [r0, g0, b0] = tempToRGB(t, isPaper);
  const r = (r0 + (255 - r0) * whiteMix) | 0;
  const g = (g0 + (255 - g0) * whiteMix) | 0;
  const b = (b0 + (255 - b0) * whiteMix) | 0;
  return alpha >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function commitArrow(g, depth, ball, parentArrowIdx = -1, isSeed = false) {
  const arrowIdx = arrows.length;
  g.depth = depth;
  g.ballId = ball.id;
  g.parentArrowIdx = parentArrowIdx;
  g.isSeed = isSeed;
  g.bornAt = performance.now();
  g.temp = 0;
  g.targetTemp = 0;
  g.decayStart = -1;
  g.decayDuration = 0;
  g.neighbors = [];

  // Elastic spring displacement & velocity
  g.ox = 0;
  g.oy = 0;
  g.ovx = 0;
  g.ovy = 0;
  // Cached deformed base/tip offsets for glued parent-midpoint rendering
  g.bx = 0;
  g.by = 0;

  arrows.push(g);

  // Link topological + spatial neighbors for both insulation and elastic jiggle coupling
  const linkRadius = arrowLenCm * PX_PER_CM * 1.55;
  const near = getNearbyArrows(g.mx, g.my, linkRadius);
  for (let i = 0; i < near.length; i++) {
    const nbIdx = near[i];
    if (nbIdx === arrowIdx) continue;
    g.neighbors.push(nbIdx);
    arrows[nbIdx].neighbors.push(arrowIdx);
  }
  if (parentArrowIdx >= 0 && !g.neighbors.includes(parentArrowIdx)) {
    g.neighbors.push(parentArrowIdx);
    arrows[parentArrowIdx].neighbors.push(arrowIdx);
  }
  addArrowToMidpointGrid(arrowIdx);

  for (let i = 0; i < 3; i++) {
    const segIdx = segments.length;
    segments.push({ ...g.segs[i], arrowIdx, isShaft: i === 0 });
    addSegmentToGrid(segIdx);
  }

  // Register left (-1) and right (+1) midpoint slots on this ball
  const dist2 = (g.mx - ball.originX) ** 2 + (g.my - ball.originY) ** 2;
  ball.openSlots.push({ arrowIdx, side: -1, mx: g.mx, my: g.my, dist2 });
  ball.openSlots.push({ arrowIdx, side: +1, mx: g.mx, my: g.my, dist2 });

  checkEdgeZoom(g);
  recomputeTemperatures();
  return arrowIdx;
}

function tryPlaceFromSlot(slot, ball) {
  const parent = arrows[slot.arrowIdx];
  const targetLen = arrowLenCm * PX_PER_CM;
  const headLen = headLenCm * PX_PER_CM;
  const minLen = Math.max(headLen * 0.9, targetLen * minLenRatio);

  const rx = slot.mx - ball.originX;
  const ry = slot.my - ball.originY;
  const rLen = Math.hypot(rx, ry) || 1;

  const sx = slot.mx;
  const sy = slot.my;

  const rootIgnoreSet = new Set([slot.arrowIdx]);
  for (let i = 0; i < arrows.length; i++) {
    if (arrows[i].parentArrowIdx === slot.arrowIdx) {
      rootIgnoreSet.add(i);
    }
  }

  const span = Math.max(1, maxAngleDeg - minAngleDeg);
  const targetDeg = minAngleDeg + ((slot.arrowIdx * 23 + (slot.side > 0 ? 19 : 0)) % (span + 1));
  const stepDeg = span <= 20 ? 1 : 3;

  const candidates = [];
  for (let deg = minAngleDeg; deg <= maxAngleDeg; deg += stepDeg) {
    const angle = parent.angle + slot.side * ((deg * Math.PI) / 180);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    if (requireOutward) {
      const outwardDot = (dx * rx + dy * ry) / rLen;
      if (outwardDot <= 0.01) continue;
    }
    const priority = Math.abs(deg - targetDeg);
    candidates.push({ angle, priority });
  }

  candidates.sort((a, b) => a.priority - b.priority);

  let bestCandidate = null;
  let bestLen = -1;

  for (let i = 0; i < candidates.length; i++) {
    const { angle } = candidates[i];

    const fullG = makeArrowGeometry(sx, sy, angle, targetLen, headLen);
    if (isArrowClear(fullG, slot.arrowIdx, rootIgnoreSet)) {
      return fullG;
    }

    const minG = makeArrowGeometry(sx, sy, angle, minLen, headLen);
    if (!isArrowClear(minG, slot.arrowIdx, rootIgnoreSet)) continue;

    let lo = minLen;
    let hi = targetLen;
    let bestHere = minG;
    for (let iter = 0; iter < 6; iter++) {
      const mid = (lo + hi) * 0.5;
      const g = makeArrowGeometry(sx, sy, angle, mid, headLen);
      if (isArrowClear(g, slot.arrowIdx, rootIgnoreSet)) {
        bestHere = g;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    if (bestHere.len > bestLen) {
      bestLen = bestHere.len;
      bestCandidate = bestHere;
      if (bestLen >= targetLen * 0.88) return bestCandidate;
    }
  }

  return bestCandidate;
}

function addOneArrowForBall(ball) {
  while (ball.openSlots.length > 0) {
    let bestIdx = 0;
    let bestD2 = ball.openSlots[0].dist2;
    for (let i = 1; i < ball.openSlots.length; i++) {
      if (ball.openSlots[i].dist2 < bestD2) {
        bestD2 = ball.openSlots[i].dist2;
        bestIdx = i;
      }
    }

    const slot = ball.openSlots.splice(bestIdx, 1)[0];
    const src = arrows[slot.arrowIdx];
    if (!src || src.scarred || src.decayStart >= 0) continue;
    const placed = tryPlaceFromSlot(slot, ball);
    if (placed) {
      const parentDepth = arrows[slot.arrowIdx].depth;
      commitArrow(placed, parentDepth + 1, ball, slot.arrowIdx);
      return true;
    }
  }
  ball.exhausted = true;
  return false;
}

function addOneArrow() {
  if (balls.length === 0) return false;
  for (let tries = 0; tries < balls.length; tries++) {
    const idx = nextBallTurn % balls.length;
    nextBallTurn = (idx + 1) % balls.length;
    const ball = balls[idx];
    if (!ball.exhausted && addOneArrowForBall(ball)) {
      return true;
    }
  }
  return false;
}

function spawnBall(wx, wy) {
  const len = arrowLenCm * PX_PER_CM;
  const headLen = headLenCm * PX_PER_CM;
  const ball = {
    id: balls.length,
    originX: wx,
    originY: wy,
    openSlots: [],
    exhausted: false,
    seedIndices: [],
  };

  // Rule 1: 3 arrows connected at the base, pointing 120° apart
  const startAngle = -Math.PI * 0.5;
  const seedGeoms = [];
  for (let i = 0; i < 3; i++) {
    const a = startAngle + (i * Math.PI * 2) / 3;
    const g = makeArrowGeometry(wx, wy, a, len, headLen);
    // For additional balls (double-click), ensure the 3 seed arrows don't overlap existing arrows
    if (balls.length > 0 && !isArrowClear(g, -1, null)) {
      return false;
    }
    seedGeoms.push(g);
  }

  balls.push(ball);
  for (let i = 0; i < 3; i++) {
    const idx = commitArrow(seedGeoms[i], 0, ball, -1, true);
    ball.seedIndices.push(idx);
  }
  // Connect the 3 seed arrows to each other so the center wiggles cohesively
  for (let i = 0; i < 3; i++) {
    const a = arrows[ball.seedIndices[i]];
    for (let j = 0; j < 3; j++) {
      if (i === j) continue;
      const other = ball.seedIndices[j];
      if (!a.neighbors.includes(other)) a.neighbors.push(other);
    }
  }
  // Give a playful subtle pop impulse on new ball spawn
  for (let i = 0; i < 3; i++) {
    const a = arrows[ball.seedIndices[i]];
    a.ovx += Math.cos(a.angle) * 2.2;
    a.ovy += Math.sin(a.angle) * 2.2;
  }
  updateMeta();
  return true;
}

function resetWorld(cx = W * 0.5, cy = H * 0.5) {
  balls = [];
  arrows = [];
  segments = [];
  spatialGrid.clear();
  arrowGrid.clear();
  nextBallTurn = 0;
  accumulator = 0;
  decayTimerSec = 0;
  spawnTimerSec = 0;
  zoom = 1.0;
  targetZoom = 1.0;
  spawnBall(cx, cy);
}

// --- Chaos: Smooth Fade-to-White Decay, Staggered Orphan Cascades, & Nearby Body Spawning ---
function startArrowDecay(arrow, now, delayMs = 0) {
  if (arrow.decayStart >= 0) return;
  arrow.decayStart = now + delayMs;
  arrow.decayDuration = Math.max(250, decayDurationSec * 1000);
}

function triggerRandomDecay(now) {
  const eligible = [];
  for (let i = 0; i < arrows.length; i++) {
    if (arrows[i].decayStart < 0) eligible.push(i);
  }
  if (eligible.length === 0) return;
  const pick = eligible[(Math.random() * eligible.length) | 0];
  startArrowDecay(arrows[pick], now);
}

function spawnNearbyBody() {
  if (balls.length === 0) {
    spawnBall(W * 0.5, H * 0.5);
    return;
  }
  if (balls.length >= 18) return;

  const host = balls[(Math.random() * balls.length) | 0];
  const minR = arrowLenCm * PX_PER_CM * 2.2;
  let maxD = minR;
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    if (a.ballId !== host.id) continue;
    const d = Math.hypot(a.x2 - host.originX, a.y2 - host.originY);
    if (d > maxD) maxD = d;
  }

  for (let attempt = 0; attempt < 24; attempt++) {
    const ang = Math.random() * Math.PI * 2;
    const mult = 1.5 + Math.random() * 1.0; // 1.5x to 2.5x host radius
    const wx = host.originX + Math.cos(ang) * maxD * mult;
    const wy = host.originY + Math.sin(ang) * maxD * mult;
    if (spawnBall(wx, wy)) return;
  }
}

function removeArrowSet(removed, now, cascadeOrphans = false) {
  if (removed.size === 0) return;

  // Any arrow that loses a child can no longer grow new arrows on either side
  const scarredOldParents = new Set();
  for (const idx of removed) {
    const p = arrows[idx].parentArrowIdx;
    if (p >= 0 && !removed.has(p)) {
      scarredOldParents.add(p);
      arrows[p].scarred = true;
    }
  }

  // Compact surviving arrows and remap indices cleanly
  const oldToNew = new Int32Array(arrows.length);
  oldToNew.fill(-1);
  const kept = [];
  const newlyOrphaned = [];

  for (let i = 0; i < arrows.length; i++) {
    if (!removed.has(i)) {
      const a = arrows[i];
      if (cascadeOrphans && a.parentArrowIdx >= 0 && removed.has(a.parentArrowIdx)) {
        newlyOrphaned.push(a);
      }
      oldToNew[i] = kept.length;
      kept.push(a);
    }
  }
  arrows = kept;

  // Rebuild segments, spatial grids, and neighbor links
  segments = [];
  spatialGrid.clear();
  arrowGrid.clear();
  const linkRadius = arrowLenCm * PX_PER_CM * 1.55;

  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    a.parentArrowIdx = a.parentArrowIdx >= 0 ? oldToNew[a.parentArrowIdx] : -1;
    a.neighbors = [];
    addArrowToMidpointGrid(i);
    for (let s = 0; s < 3; s++) {
      const segIdx = segments.length;
      segments.push({ ...a.segs[s], arrowIdx: i, isShaft: s === 0 });
      addSegmentToGrid(segIdx);
    }
  }

  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const near = getNearbyArrows(a.mx, a.my, linkRadius);
    for (let k = 0; k < near.length; k++) {
      const j = near[k];
      if (j !== i && !a.neighbors.includes(j)) a.neighbors.push(j);
    }
    if (a.parentArrowIdx >= 0) {
      const p = a.parentArrowIdx;
      if (!a.neighbors.includes(p)) a.neighbors.push(p);
      if (!arrows[p].neighbors.includes(i)) arrows[p].neighbors.push(i);
    }
  }

  // Remap openSlots & seedIndices on each ball, dropping any empty balls
  const keptBalls = [];
  const ballIdMap = new Int32Array(balls.length);
  ballIdMap.fill(-1);
  for (let b = 0; b < balls.length; b++) {
    const ball = balls[b];
    ball.seedIndices = ball.seedIndices.map((idx) => oldToNew[idx]).filter((idx) => idx >= 0);
    ball.openSlots = ball.openSlots
      .filter((slot) => oldToNew[slot.arrowIdx] >= 0 && !scarredOldParents.has(slot.arrowIdx))
      .map((slot) => ({ ...slot, arrowIdx: oldToNew[slot.arrowIdx] }));
    const hasArrows = arrows.some((a) => a.ballId === b);
    if (hasArrows) {
      ballIdMap[b] = keptBalls.length;
      ball.id = keptBalls.length;
      keptBalls.push(ball);
    }
  }
  balls = keptBalls;
  for (let i = 0; i < arrows.length; i++) {
    arrows[i].ballId = ballIdMap[arrows[i].ballId];
  }
  if (balls.length > 0) nextBallTurn %= balls.length;

  // Trigger staggered cascade decay (0.25-2.0s random delay) on every non-seed arrow that lost its parent
  if (cascadeOrphans) {
    for (let i = 0; i < newlyOrphaned.length; i++) {
      const a = newlyOrphaned[i];
      if (!a.isSeed && a.parentArrowIdx < 0) {
        const delayMs = (0.25 + Math.random() * 1.75) * 1000;
        startArrowDecay(a, now, delayMs);
      }
    }
  }

  recomputeTemperatures();
  updateMeta();
}

function stepChaos(dtSec, now) {
  if (decayIntervalSec > 0 && arrows.length > 0) {
    decayTimerSec += dtSec;
    if (decayTimerSec >= decayIntervalSec) {
      decayTimerSec %= decayIntervalSec;
      triggerRandomDecay(now);
    }
  }

  if (spawnIntervalSec > 0) {
    spawnTimerSec += dtSec;
    if (spawnTimerSec >= spawnIntervalSec) {
      spawnTimerSec %= spawnIntervalSec;
      spawnNearbyBody();
    }
  }

  // Collect any arrows whose decay animation has completed
  const finished = new Set();
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    if (a.decayStart >= 0 && now - a.decayStart >= a.decayDuration) {
      finished.add(i);
    }
  }
  if (finished.size > 0) {
    removeArrowSet(finished, now, true);
  }
}

// --- Elastic Spring Wiggle / Jiggle Physics ---
function stepElasticPhysics() {
  const n = arrows.length;
  if (n === 0) return;

  const anchorK = 0.085;
  const neighborK = 0.14;
  const damping = 0.87;
  const maxDisp = 65 / Math.max(0.25, zoom);

  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    let fx = -a.ox * anchorK;
    let fy = -a.oy * anchorK;

    const nbs = a.neighbors;
    const nbCount = nbs.length;
    if (nbCount > 0) {
      let sx = 0, sy = 0;
      for (let k = 0; k < nbCount; k++) {
        const nb = arrows[nbs[k]];
        sx += nb.ox - a.ox;
        sy += nb.oy - a.oy;
      }
      fx += (sx / nbCount) * neighborK * 2.4;
      fy += (sy / nbCount) * neighborK * 2.4;
    }

    a.ovx = (a.ovx + fx) * damping;
    a.ovy = (a.ovy + fy) * damping;
  }

  for (let i = 0; i < n; i++) {
    const a = arrows[i];
    a.ox += a.ovx;
    a.oy += a.ovy;
    const d = Math.hypot(a.ox, a.oy);
    if (d > maxDisp) {
      a.ox = (a.ox / d) * maxDisp;
      a.oy = (a.oy / d) * maxDisp;
    }
  }
}

function applyDragImpulse(wx, wy, dx, dy) {
  const grabRadius = 115 / Math.max(0.25, zoom);
  const r2 = grabRadius * grabRadius;
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const dist2 = (a.mx + a.ox - wx) ** 2 + (a.my + a.oy - wy) ** 2;
    if (dist2 < r2) {
      const falloff = 1 - Math.sqrt(dist2) / grabRadius;
      const strength = falloff * falloff * 0.55;
      a.ovx += dx * strength;
      a.ovy += dy * strength;
    }
  }
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (balls.length === 0) {
    resetWorld(W * 0.5, H * 0.5);
  }
}

function drawBackground() {
  if (paperMode) {
    ctx.fillStyle = '#f6f1e7';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(72, 110, 175, 0.11)';
    ctx.lineWidth = 1;
    const step = Math.max(8, PX_PER_CM * 0.5 * zoom);
    const cx = W * 0.5;
    const cy = H * 0.5;
    ctx.beginPath();
    for (let x = cx % step; x < W; x += step) {
      ctx.moveTo(x, 0); ctx.lineTo(x, H);
    }
    for (let y = cy % step; y < H; y += step) {
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0b0d15';
    ctx.fillRect(0, 0, W, H);
  }
}

function draw(now) {
  zoom += (targetZoom - zoom) * 0.035;
  stepElasticPhysics();
  drawBackground();

  const cx = W * 0.5;
  const cy = H * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = (paperMode ? 1.5 : 1.45) / Math.pow(zoom, 0.45);

  // Precompute cohesive center displacement for each ball's 3 seed arrows
  const ballCenterOffX = new Float32Array(balls.length);
  const ballCenterOffY = new Float32Array(balls.length);
  for (let b = 0; b < balls.length; b++) {
    const seeds = balls[b].seedIndices;
    let sx = 0, sy = 0;
    for (let k = 0; k < seeds.length; k++) {
      sx += arrows[seeds[k]].ox;
      sy += arrows[seeds[k]].oy;
    }
    ballCenterOffX[b] = sx / Math.max(1, seeds.length);
    ballCenterOffY[b] = sy / Math.max(1, seeds.length);
  }

  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    a.temp += (a.targetTemp - a.temp) * 0.045;

    // Decay visual: smooth fade to white over 1s (capped at half duration), then fade away
    let whiteMix = 0;
    let alpha = 1;
    if (a.decayStart >= 0 && now >= a.decayStart) {
      const elapsed = now - a.decayStart;
      const whiteMs = Math.min(1000, a.decayDuration * 0.5);
      if (elapsed < whiteMs) {
        whiteMix = elapsed / whiteMs;
        alpha = 1;
      } else {
        whiteMix = 1;
        const fadeMs = Math.max(1, a.decayDuration - whiteMs);
        alpha = Math.max(0, 1 - (elapsed - whiteMs) / fadeMs);
      }
    }
    ctx.strokeStyle = tempToColor(a.temp, paperMode, whiteMix, alpha);

    // Keep child arrow bases elastically glued to their parent's deformed midpoint!
    if (a.parentArrowIdx >= 0) {
      const p = arrows[a.parentArrowIdx];
      a.bx = (p.bx + p.ox) * 0.5;
      a.by = (p.by + p.oy) * 0.5;
    } else if (a.isSeed) {
      a.bx = ballCenterOffX[a.ballId];
      a.by = ballCenterOffY[a.ballId];
    } else {
      // Orphaned arrow floats smoothly with its own elastic offset while decaying
      a.bx = a.ox;
      a.by = a.oy;
    }

    const x1 = a.x1 + a.bx;
    const y1 = a.y1 + a.by;
    const x2 = a.x2 + a.ox;
    const y2 = a.y2 + a.oy;

    // Flex arrowhead orientation smoothly along the deformed shaft
    const defAngle = Math.atan2(y2 - y1, x2 - x1);
    const aL = defAngle + Math.PI - HEAD_ANGLE;
    const aR = defAngle + Math.PI + HEAD_ANGLE;
    const lx = x2 + Math.cos(aL) * a.headLen;
    const ly = y2 + Math.sin(aL) * a.headLen;
    const rx = x2 + Math.cos(aR) * a.headLen;
    const ry = y2 + Math.sin(aR) * a.headLen;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x2, y2);
    ctx.lineTo(lx, ly);
    ctx.moveTo(x2, y2);
    ctx.lineTo(rx, ry);
    ctx.stroke();
  }

  // Draw each ball's glowing thermal center dot (only while it still has seed arrows)
  const dotR = 2.4 / Math.pow(zoom, 0.45);
  for (let b = 0; b < balls.length; b++) {
    const ball = balls[b];
    const seeds = ball.seedIndices;
    if (seeds.length === 0) continue;
    let coreTemp = 0;
    for (let k = 0; k < seeds.length; k++) coreTemp += arrows[seeds[k]].temp;
    coreTemp /= seeds.length;

    ctx.fillStyle = tempToColor(coreTemp, paperMode);
    ctx.beginPath();
    ctx.arc(ball.originX + ballCenterOffX[b], ball.originY + ballCenterOffY[b], dotR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function updateMeta() {
  const ballStr = balls.length > 1 ? ` · ${balls.length} balls` : '';
  const zoomStr = targetZoom < 0.99 ? ` · ${Math.round(targetZoom * 100)}% zoom` : '';
  shell.setMeta(`${arrows.length.toLocaleString()} arrows${ballStr} · ${ratePerSec}/sec${zoomStr}`);
}

// Click & drag to wiggle/jiggle the ball(s) elastically
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  const w = screenToWorld(e.clientX, e.clientY);
  dragWorldX = w.x;
  dragWorldY = w.y;
  lastDragWorldX = w.x;
  lastDragWorldY = w.y;
  canvas.style.cursor = 'grabbing';
});

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const w = screenToWorld(e.clientX, e.clientY);
  const dx = w.x - lastDragWorldX;
  const dy = w.y - lastDragWorldY;
  lastDragWorldX = w.x;
  lastDragWorldY = w.y;
  dragWorldX = w.x;
  dragWorldY = w.y;
  applyDragImpulse(dragWorldX, dragWorldY, dx, dy);
});

window.addEventListener('pointerup', () => {
  dragging = false;
  canvas.style.cursor = 'grab';
});

function findArrowAtWorld(wx, wy) {
  const hitR = Math.max(9, 11 / Math.max(0.25, zoom));
  const hitR2 = hitR * hitR;
  let bestIdx = -1;
  let bestD2 = hitR2;
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const d2 = pointToSegDist2(wx, wy, a.x1 + a.bx, a.y1 + a.by, a.x2 + a.ox, a.y2 + a.oy);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function pruneBranch(rootIdx) {
  if (rootIdx < 0 || rootIdx >= arrows.length) return;

  // Collect rootIdx and all downstream descendants via BFS
  const removed = new Set([rootIdx]);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < arrows.length; i++) {
      if (!removed.has(i) && removed.has(arrows[i].parentArrowIdx)) {
        removed.add(i);
        changed = true;
      }
    }
  }

  // Elastic snap-back impulse on the surviving parent arrow
  const rootArrow = arrows[rootIdx];
  if (rootArrow.parentArrowIdx >= 0 && !removed.has(rootArrow.parentArrowIdx)) {
    const p = arrows[rootArrow.parentArrowIdx];
    p.ovx -= Math.cos(rootArrow.angle) * 4.5;
    p.ovy -= Math.sin(rootArrow.angle) * 4.5;
  }

  removeArrowSet(removed, performance.now(), false);
}

// Double-click a line to prune that branch (and expose cold interior),
// or double-click empty space to spawn a new ball!
canvas.addEventListener('dblclick', (e) => {
  const w = screenToWorld(e.clientX, e.clientY);
  const hitIdx = findArrowAtWorld(w.x, w.y);
  if (hitIdx >= 0) {
    pruneBranch(hitIdx);
  } else {
    spawnBall(w.x, w.y);
  }
});

canvas.style.cursor = 'grab';

function rebuildSpatialGrid() {
  spatialGrid.clear();
  for (let i = 0; i < segments.length; i++) {
    addSegmentToGrid(i);
  }
}

// UI controls — live-update rules for all future arrows without resetting
document.getElementById('sl-len').addEventListener('input', (e) => {
  arrowLenCm = Number(e.target.value);
  document.getElementById('val-len').textContent = `${arrowLenCm.toFixed(2)} cm`;
});

document.getElementById('sl-head').addEventListener('input', (e) => {
  headLenCm = Number(e.target.value);
  document.getElementById('val-head').textContent = `${headLenCm.toFixed(2)} cm`;
});

document.getElementById('sl-min').addEventListener('input', (e) => {
  minLenRatio = Number(e.target.value) / 100;
  document.getElementById('val-min').textContent = `${e.target.value}%`;
});

document.getElementById('sl-gap').addEventListener('input', (e) => {
  clearanceCm = Number(e.target.value);
  clearancePx = clearanceCm * PX_PER_CM;
  document.getElementById('val-gap').textContent = `${clearanceCm.toFixed(2)} cm`;
  rebuildSpatialGrid();
});

const slAngMin = document.getElementById('sl-ang-min');
const slAngMax = document.getElementById('sl-ang-max');

slAngMin.addEventListener('input', (e) => {
  minAngleDeg = Number(e.target.value);
  if (minAngleDeg > maxAngleDeg) {
    maxAngleDeg = minAngleDeg;
    slAngMax.value = maxAngleDeg;
    document.getElementById('val-ang-max').textContent = `${maxAngleDeg}°`;
  }
  document.getElementById('val-ang-min').textContent = `${minAngleDeg}°`;
});

slAngMax.addEventListener('input', (e) => {
  maxAngleDeg = Number(e.target.value);
  if (maxAngleDeg < minAngleDeg) {
    minAngleDeg = maxAngleDeg;
    slAngMin.value = minAngleDeg;
    document.getElementById('val-ang-min').textContent = `${minAngleDeg}°`;
  }
  document.getElementById('val-ang-max').textContent = `${maxAngleDeg}°`;
});

document.getElementById('sl-rate').addEventListener('input', (e) => {
  ratePerSec = Number(e.target.value);
  document.getElementById('val-rate').textContent = `${ratePerSec} / sec`;
  updateMeta();
});

document.getElementById('chk-outward').addEventListener('change', (e) => {
  requireOutward = e.target.checked;
});

document.getElementById('sl-decay-int').addEventListener('input', (e) => {
  decayIntervalSec = Number(e.target.value);
  decayTimerSec = 0;
  document.getElementById('val-decay-int').textContent = decayIntervalSec === 0 ? 'Off' : `${decayIntervalSec}s`;
});

document.getElementById('sl-decay-dur').addEventListener('input', (e) => {
  decayDurationSec = Number(e.target.value);
  document.getElementById('val-decay-dur').textContent = `${decayDurationSec.toFixed(1)}s`;
});

document.getElementById('sl-spawn-int').addEventListener('input', (e) => {
  spawnIntervalSec = Number(e.target.value);
  spawnTimerSec = 0;
  document.getElementById('val-spawn-int').textContent = spawnIntervalSec === 0 ? 'Off' : `${spawnIntervalSec}s`;
});

document.querySelectorAll('#style-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#style-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    paperMode = btn.dataset.paper === 'true';
    document.documentElement.dataset.paper = String(paperMode);
  });
});

const shell = initShell({ onReset: () => resetWorld(W * 0.5, H * 0.5) });

// Help popover toggle (mutually exclusive with controls panel)
const btnHelp = document.getElementById('btn-help');
const helpPanel = document.getElementById('help-panel');
const btnPanel = document.getElementById('btn-panel');
const controlPanel = document.getElementById('control-panel');

function setHelpOpen(open) {
  helpPanel.hidden = !open;
  btnHelp.setAttribute('aria-expanded', String(open));
  if (open && controlPanel && !controlPanel.hidden) {
    controlPanel.hidden = true;
    btnPanel.setAttribute('aria-expanded', 'false');
  }
}

btnHelp.addEventListener('click', () => setHelpOpen(helpPanel.hidden));
btnPanel.addEventListener('click', () => {
  if (!helpPanel.hidden) setHelpOpen(false);
});

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.key === '?' || e.key === 'h' || e.key === 'H') {
    setHelpOpen(helpPanel.hidden);
  } else if (e.key === 'Escape') {
    setHelpOpen(false);
    if (controlPanel && !controlPanel.hidden) {
      controlPanel.hidden = true;
      btnPanel.setAttribute('aria-expanded', 'false');
    }
  }
});

window.addEventListener('resize', resize);
resize();

function loop(now) {
  if (!lastTime) lastTime = now;
  const dtSec = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!shell.isPaused()) {
    accumulator += dtSec * ratePerSec;
    let added = 0;
    const cap = 12;
    while (accumulator >= 1 && added < cap) {
      accumulator -= 1;
      if (addOneArrow()) added++;
      else break;
    }
    if (added > 0) updateMeta();
    stepChaos(dtSec, now);
  }

  draw(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
