import { initShell, fitCanvas, createStepBudget, createFrameClock } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SQRT3 = Math.sqrt(3);
const R_MAX = 66;
const COLS = R_MAX * 2 + 7; // 139
const ROWS = R_MAX * 2 + 7; // 139
const CX = Math.floor(COLS / 2); // 69 (odd -> make 70 even for clean math)
const CY = Math.floor(ROWS / 2);
const N = COLS * ROWS;

const PRESETS = {
  dendrite: { label: 'Stellar Dendrite', beta: 0.42, gamma: 0.0018 },
  fern: { label: 'Fern Plate', beta: 0.64, gamma: 0.0006 },
  hollow: { label: 'Hollow Column', beta: 0.52, gamma: 0.0085 },
  star: { label: 'Frost Star', beta: 0.35, gamma: 0.0055 },
};

let W = 0, H = 0, dpr = 1;
let hexR = 3.5;
let originX = 0, originY = 0;

let presetKey = 'dendrite';
let beta = PRESETS.dendrite.beta;
let gamma = PRESETS.dendrite.gamma;
let stepCount = 0;
let frozenCount = 1;
let reachedEdge = false;
let time = 0;

// Flat simulation buffers
const s = new Float32Array(N);
const u = new Float32Array(N);
const sNext = new Float32Array(N);
const receptive = new Uint8Array(N);
const freezeStep = new Int32Array(N);
const insideDisk = new Uint8Array(N);
const neighbors = new Int32Array(N * 6);
const activeIndices = [];
const cellX = new Float32Array(N); // unit hex coords relative to center
const cellY = new Float32Array(N);

// Precompute 16-color crystalline ice palette (from sapphire edge -> glacial cyan -> pure white core)
const PALETTE = [
  '#1d4ed8',
  '#2563eb',
  '#3b82f6',
  '#4f96f9',
  '#60a5fa',
  '#73b6fc',
  '#86c5fd',
  '#93c5fd',
  '#a5d2fe',
  '#bae6fd',
  '#cceeff',
  '#daf2ff',
  '#e6f6ff',
  '#f0f9ff',
  '#f8fcff',
  '#ffffff',
];
const buckets = Array.from({ length: PALETTE.length }, () => []);

// Precompute pointy-top unit hex offsets
const HEX_VX = new Float32Array(6);
const HEX_VY = new Float32Array(6);
for (let k = 0; k < 6; k++) {
  const ang = (Math.PI / 3) * k - Math.PI / 6;
  HEX_VX[k] = Math.cos(ang);
  HEX_VY[k] = Math.sin(ang);
}

// Initialize hex grid topology once
function initLattice() {
  const cyParity = CY & 1;
  for (let r = 0; r < ROWS; r++) {
    const rParity = r & 1;
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const ux = ((c - CX) + (rParity - cyParity) * 0.5) * SQRT3;
      const uy = (r - CY) * 1.5;
      cellX[idx] = ux;
      cellY[idx] = uy;

      // Exact axial/cube hex distance from (CX, CY)
      const q1 = c - ((r - (r & 1)) >> 1);
      const r1 = r;
      const q0 = CX - ((CY - (CY & 1)) >> 1);
      const r0 = CY;
      const dq = q1 - q0;
      const dr = r1 - r0;
      const hexDist = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) * 0.5;

      if (hexDist < R_MAX) {
        insideDisk[idx] = 1;
        activeIndices.push(idx);
      }

      // 6 odd-r hex neighbors
      const nCoords = rParity === 0
        ? [[c + 1, r], [c - 1, r], [c, r - 1], [c - 1, r - 1], [c, r + 1], [c - 1, r + 1]]
        : [[c + 1, r], [c - 1, r], [c + 1, r - 1], [c, r - 1], [c + 1, r + 1], [c, r + 1]];

      const base = idx * 6;
      for (let k = 0; k < 6; k++) {
        const nc = nCoords[k][0];
        const nr = nCoords[k][1];
        if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
          neighbors[base + k] = nr * COLS + nc;
        } else {
          neighbors[base + k] = idx;
        }
      }
    }
  }
}

function updateLayout() {
  const minDim = Math.min(W, H);
  // Fit the full 6-fold hex disk cleanly with comfortable breathing room
  hexR = (minDim * 0.44) / (R_MAX * 1.52);
  originX = W * 0.5;
  originY = H * 0.5;
}

function updateMeta() {
  const label = PRESETS[presetKey] ? PRESETS[presetKey].label : 'Custom';
  shell.setMeta(`${label} · ${frozenCount.toLocaleString()} ice cells`);
}

function resetWorld() {
  s.fill(beta);
  sNext.fill(beta);
  freezeStep.fill(-1);
  stepCount = 0;
  frozenCount = 1;
  reachedEdge = false;

  const centerIdx = CY * COLS + CX;
  s[centerIdx] = 1.0;
  freezeStep[centerIdx] = 0;

  // Warm-up steps so a crisp symmetric crystalline core is already visible immediately
  for (let i = 0; i < 135; i++) {
    stepReiter();
  }
  updateMeta();
}

function stepReiter() {
  if (reachedEdge) return;
  stepCount++;

  // 1. Identify receptive cells (frozen or adjacent to frozen) & split diffusive vapor u
  for (let a = 0; a < activeIndices.length; a++) {
    const i = activeIndices[a];
    let isRec = s[i] >= 1.0 ? 1 : 0;
    if (!isRec) {
      const base = i * 6;
      if (
        s[neighbors[base]] >= 1.0 ||
        s[neighbors[base + 1]] >= 1.0 ||
        s[neighbors[base + 2]] >= 1.0 ||
        s[neighbors[base + 3]] >= 1.0 ||
        s[neighbors[base + 4]] >= 1.0 ||
        s[neighbors[base + 5]] >= 1.0
      ) {
        isRec = 1;
      }
    }
    receptive[i] = isRec;
    u[i] = isRec ? 0.0 : s[i];
  }

  // Keep boundary ring at constant background vapor beta
  // (non-active cells already stay at beta in s; ensure u has beta there too)
  // Since outsideDisk cells are never receptive, initialize u on boundary lazily:
  // Actually set u[i] = beta once outside disk, or simply fill u with beta before loop.
  // Doing a fast pass for boundary cells bordering active disk:
  // Note: u.fill(beta) is a native memset-speed typed array op!
  // Let's keep boundary fixed cleanly.

  // 2. Diffuse u across 6 hex neighbors (alpha = 1.0) and add gamma to receptive cells
  let fCount = 0;
  const edgeLimitSq = (R_MAX - 5) * 1.5 * ((R_MAX - 5) * 1.5);

  for (let a = 0; a < activeIndices.length; a++) {
    const i = activeIndices[a];
    const base = i * 6;
    const sumU =
      u[neighbors[base]] +
      u[neighbors[base + 1]] +
      u[neighbors[base + 2]] +
      u[neighbors[base + 3]] +
      u[neighbors[base + 4]] +
      u[neighbors[base + 5]];

    const diffused = 0.5 * u[i] + (1 / 12) * sumU;
    const val = receptive[i] ? s[i] + gamma + diffused : diffused;
    sNext[i] = val;

    if (val >= 1.0) {
      fCount++;
      if (freezeStep[i] === -1) {
        freezeStep[i] = stepCount;
        const d2 = cellX[i] * cellX[i] + cellY[i] * cellY[i];
        if (d2 > edgeLimitSq) reachedEdge = true;
      }
    }
  }

  // Copy back to s (keeping outer boundary at beta)
  for (let a = 0; a < activeIndices.length; a++) {
    const i = activeIndices[a];
    s[i] = sNext[i];
  }
  frozenCount = fCount;
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  // Deep glacial night background
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  // Subtle cold sapphire radial backlight
  const maxR = Math.min(W, H) * 0.52;
  const bgGrad = ctx.createRadialGradient(originX, originY, maxR * 0.05, originX, originY, maxR);
  bgGrad.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
  bgGrad.addColorStop(0.55, 'rgba(30, 58, 138, 0.06)');
  bgGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Clear color buckets
  for (let b = 0; b < buckets.length; b++) buckets[b].length = 0;

  // 1. Subtle shimmering vapor depletion halo around active growth tips
  const shimmer = 0.88 + 0.12 * Math.sin(time * 2.2);
  ctx.fillStyle = `rgba(147, 197, 253, ${(0.11 * shimmer).toFixed(3)})`;
  ctx.beginPath();
  const haloR = Math.max(1.1, hexR * 0.85);
  for (let a = 0; a < activeIndices.length; a++) {
    const i = activeIndices[a];
    const val = s[i];
    if (val >= 1.0) {
      // Bucket frozen cell by ice density + freeze age
      const ageNorm = stepCount > 0 ? freezeStep[i] / stepCount : 0;
      const massNorm = Math.min(1, (val - 1.0) / 0.85);
      // Young delicate tips are bright icy white/cyan; older dense ridges glow rich glacial blue-white
      const score = Math.max(0, Math.min(0.999, 0.45 * (1 - ageNorm) + 0.55 * massNorm + 0.18));
      const bIdx = Math.floor(score * PALETTE.length);
      buckets[bIdx].push(i);
    } else if (receptive[i]) {
      // Immediate boundary rim shimmer
      const px = originX + cellX[i] * hexR;
      const py = originY + cellY[i] * hexR;
      ctx.moveTo(px + haloR, py);
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
    } else {
      const diff = beta - val;
      if (diff > 0.035) {
        const px = originX + cellX[i] * hexR;
        const py = originY + cellY[i] * hexR;
        const rDot = haloR * Math.min(1.0, diff * 4.2);
        ctx.moveTo(px + rDot, py);
        ctx.arc(px, py, rDot, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill();

  // 2. Render frozen crystal cells as crisp hexagons batched by color bucket
  const drawR = hexR * 1.06; // slight overlap eliminates hairline seams
  for (let b = 0; b < PALETTE.length; b++) {
    const list = buckets[b];
    if (list.length === 0) continue;
    ctx.fillStyle = PALETTE[b];
    ctx.beginPath();
    for (let k = 0; k < list.length; k++) {
      const i = list[k];
      const px = originX + cellX[i] * hexR;
      const py = originY + cellY[i] * hexR;
      ctx.moveTo(px + HEX_VX[0] * drawR, py + HEX_VY[0] * drawR);
      ctx.lineTo(px + HEX_VX[1] * drawR, py + HEX_VY[1] * drawR);
      ctx.lineTo(px + HEX_VX[2] * drawR, py + HEX_VY[2] * drawR);
      ctx.lineTo(px + HEX_VX[3] * drawR, py + HEX_VY[3] * drawR);
      ctx.lineTo(px + HEX_VX[4] * drawR, py + HEX_VY[4] * drawR);
      ctx.lineTo(px + HEX_VX[5] * drawR, py + HEX_VY[5] * drawR);
      ctx.closePath();
    }
    ctx.fill();
  }

  ctx.restore();
}

function screenToCell(sx, sy) {
  const ux = (sx - originX) / hexR;
  const uy = (sy - originY) / hexR;
  const r = Math.round(uy / 1.5 + CY);
  if (r < 1 || r >= ROWS - 1) return -1;
  const rParity = r & 1;
  const cyParity = CY & 1;
  const c = Math.round(ux / SQRT3 + CX - (rParity - cyParity) * 0.5);
  if (c < 1 || c >= COLS - 1) return -1;
  const idx = r * COLS + c;
  return insideDisk[idx] ? idx : -1;
}

const pointer = { down: false, moved: false, startX: 0, startY: 0 };

function boostVaporAt(sx, sy) {
  const idx = screenToCell(sx, sy);
  if (idx === -1) return;
  const r0 = Math.floor(idx / COLS);
  const c0 = idx % COLS;
  for (let dr = -3; dr <= 3; dr++) {
    for (let dc = -3; dc <= 3; dc++) {
      if (dr * dr + dc * dc > 10) continue;
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) continue;
      const j = r * COLS + c;
      if (insideDisk[j] && s[j] < 0.98) {
        s[j] = Math.min(0.96, s[j] + 0.14);
      }
    }
  }
  reachedEdge = false;
}

canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  pointer.moved = false;
  pointer.startX = e.clientX;
  pointer.startY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.down) return;
  if (Math.hypot(e.clientX - pointer.startX, e.clientY - pointer.startY) > 6) {
    pointer.moved = true;
  }
  if (pointer.moved) {
    boostVaporAt(e.clientX, e.clientY);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (pointer.down && !pointer.moved) {
    const idx = screenToCell(e.clientX, e.clientY);
    if (idx !== -1) {
      s[idx] = 1.0;
      if (freezeStep[idx] === -1) freezeStep[idx] = stepCount;
      reachedEdge = false;
    }
  }
  pointer.down = false;
  pointer.moved = false;
});

canvas.addEventListener('pointercancel', () => {
  pointer.down = false;
  pointer.moved = false;
});

// Controls
const slBeta = document.getElementById('sl-beta');
const valBeta = document.getElementById('val-beta');
const slGamma = document.getElementById('sl-gamma');
const valGamma = document.getElementById('val-gamma');

function syncSliders() {
  slBeta.value = beta.toFixed(2);
  valBeta.textContent = beta.toFixed(2);
  slGamma.value = gamma.toFixed(4);
  valGamma.textContent = gamma.toFixed(4);
}

slBeta.addEventListener('input', (e) => {
  beta = Number(e.target.value);
  valBeta.textContent = beta.toFixed(2);
  // Update outer reservoir cells immediately
  for (let i = 0; i < N; i++) {
    if (!insideDisk[i]) {
      s[i] = beta;
      u[i] = beta;
    }
  }
});

slGamma.addEventListener('input', (e) => {
  gamma = Number(e.target.value);
  valGamma.textContent = gamma.toFixed(4);
});

document.getElementById('preset-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  presetKey = btn.dataset.preset;
  const p = PRESETS[presetKey];
  if (!p) return;
  beta = p.beta;
  gamma = p.gamma;
  syncSliders();
  document.querySelectorAll('#preset-chips .chip').forEach((c) => {
    c.classList.toggle('active', c === btn);
  });
  u.fill(beta);
  resetWorld();
});

function handleResize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
  updateLayout();
}

initLattice();
u.fill(beta);
const shell = initShell({ onReset: () => { u.fill(beta); resetWorld(); }, slug: 'snowflake-growth' });
window.addEventListener('resize', handleResize);
handleResize();
resetWorld();

let frame = 0;
const consumeSteps = createStepBudget();
const tickFrame = createFrameClock();
function loop(now) {
  time += 0.016 * tickFrame(now);
  const steps = consumeSteps(now, 7);
  if (!shell.isPaused() && steps > 0) {
    // 7 Reiter steps @ 60Hz -> full lush dendrite blooms in ~1.5-2 seconds
    for (let k = 0; k < steps; k++) stepReiter();
    frame++;
    if (frame % 10 === 0) updateMeta();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
