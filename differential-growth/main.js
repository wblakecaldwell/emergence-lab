import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let loops = [];
let preset = 'coral';
let baseRepel = 24;
let growthSpeed = 6;
let frameCount = 0;

// Pointer state for click-to-plant vs drag-to-push
const pointer = {
  down: false,
  x: 0,
  y: 0,
  startX: 0,
  startY: 0,
  moved: false,
};

// Spatial hash grid (reused per step)
let gridCols = 1;
let gridRows = 1;
let gridHeads = new Int32Array(1);
let nodeNext = new Int32Array(2048);
let flatNodes = [];

const PRESET_LABELS = {
  coral: 'Lichen Ring',
  multi: 'Multi-Seed',
  constricted: 'Constricted',
};

function getScale() {
  const minDim = Math.min(W, H);
  return Math.max(0.55, Math.min(1.15, minDim / 640));
}

function getEffectiveRepel() {
  return baseRepel * getScale();
}

function getMaxNodes() {
  return Math.min(W, H) < 420 ? 950 : 1500;
}

function createWavyRing(cx, cy, radius, count, lobes = 5, amp = 0.14, hueOffset = 0) {
  const pts = [];
  const phase = Math.random() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius * (
      1 +
      amp * Math.sin(a * lobes + phase) +
      amp * 0.45 * Math.cos(a * (lobes + 3) - phase * 1.3)
    );
    pts.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      fx: 0,
      fy: 0,
      age: 0,
    });
  }
  return { pts, hueOffset };
}

function totalNodeCount() {
  let n = 0;
  for (let l = 0; l < loops.length; l++) n += loops[l].pts.length;
  return n;
}

function updateMeta() {
  shell.setMeta(`${PRESET_LABELS[preset]} · ${totalNodeCount()} nodes`);
}

function resetWorld() {
  loops = [];
  frameCount = 0;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const minDim = Math.min(W, H);

  if (preset === 'coral') {
    const r = minDim * 0.16;
    loops.push(createWavyRing(cx, cy, r, 48, 6, 0.16, 0));
  } else if (preset === 'multi') {
    const spread = minDim * 0.19;
    const r = minDim * 0.085;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI * 0.5;
      loops.push(
        createWavyRing(
          cx + Math.cos(a) * spread,
          cy + Math.sin(a) * spread,
          r,
          28,
          5,
          0.14,
          i * 22
        )
      );
    }
  } else if (preset === 'constricted') {
    const r = minDim * 0.14;
    loops.push(createWavyRing(cx, cy, r, 46, 7, 0.18, 10));
  }

  // Warm-up so organic folds are already blooming immediately
  const warmupSteps = preset === 'constricted' ? 95 : 85;
  for (let i = 0; i < warmupSteps; i++) {
    stepSim(true);
  }
  updateMeta();
}

function stepSim(isWarmup = false) {
  const repR = getEffectiveRepel();
  const repR2 = repR * repR;
  const restLen = repR * 0.36;
  const maxEdge = repR * 0.50;
  const maxNodes = getMaxNodes();

  // Build flat node list + spatial hash
  flatNodes.length = 0;
  for (let l = 0; l < loops.length; l++) {
    const pts = loops[l].pts;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      p.fx = 0;
      p.fy = 0;
      p.age += 1;
      flatNodes.push(p);
    }
  }

  const N = flatNodes.length;
  if (N === 0) return;

  const cellSize = Math.max(8, repR);
  gridCols = Math.max(1, Math.ceil(W / cellSize));
  gridRows = Math.max(1, Math.ceil(H / cellSize));
  const numCells = gridCols * gridRows;
  if (gridHeads.length < numCells) gridHeads = new Int32Array(numCells);
  gridHeads.fill(-1);
  if (nodeNext.length < N) nodeNext = new Int32Array(Math.max(N * 2, 2048));

  for (let i = 0; i < N; i++) {
    const p = flatNodes[i];
    const cx = Math.max(0, Math.min(gridCols - 1, (p.x / cellSize) | 0));
    const cy = Math.max(0, Math.min(gridRows - 1, (p.y / cellSize) | 0));
    const cell = cy * gridCols + cx;
    nodeNext[i] = gridHeads[cell];
    gridHeads[cell] = i;
  }

  // 1. Short-range repulsion via spatial hash
  const repelStrength = 0.85;
  for (let i = 0; i < N; i++) {
    const a = flatNodes[i];
    const cx = Math.max(0, Math.min(gridCols - 1, (a.x / cellSize) | 0));
    const cy = Math.max(0, Math.min(gridRows - 1, (a.y / cellSize) | 0));

    const x0 = cx > 0 ? cx - 1 : 0;
    const x1 = cx < gridCols - 1 ? cx + 1 : gridCols - 1;
    const y0 = cy > 0 ? cy - 1 : 0;
    const y1 = cy < gridRows - 1 ? cy + 1 : gridRows - 1;

    for (let gy = y0; gy <= y1; gy++) {
      const rowOff = gy * gridCols;
      for (let gx = x0; gx <= x1; gx++) {
        let j = gridHeads[rowOff + gx];
        while (j !== -1) {
          if (j > i) {
            const b = flatNodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < repR2 && d2 > 0.0001) {
              const d = Math.sqrt(d2);
              const t = 1 - d / repR;
              const f = t * t * repelStrength;
              const nx = (dx / d) * f;
              const ny = (dy / d) * f;
              a.fx += nx;
              a.fy += ny;
              b.fx -= nx;
              b.fy -= ny;
            }
          }
          j = nodeNext[j];
        }
      }
    }
  }

  // 2. Chain spring attraction + smoothing fairing along each closed loop
  const springK = 0.24;
  const smoothK = 0.14;
  for (let l = 0; l < loops.length; l++) {
    const pts = loops[l].pts;
    const len = pts.length;
    if (len < 3) continue;
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      const prev = pts[(i - 1 + len) % len];
      const next = pts[(i + 1) % len];

      // Spring to next
      const dx = next.x - p.x;
      const dy = next.y - p.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const diff = (d - restLen) * springK;
      const sx = (dx / d) * diff;
      const sy = (dy / d) * diff;
      p.fx += sx;
      p.fy += sy;
      next.fx -= sx;
      next.fy -= sy;

      // Fairing toward neighbor midpoint keeps folds smooth & organic
      const mx = (prev.x + next.x) * 0.5;
      const my = (prev.y + next.y) * 0.5;
      p.fx += (mx - p.x) * smoothK;
      p.fy += (my - p.y) * smoothK;
    }
  }

  // 3. Interactive pointer push + boundary confinement
  const cxW = W * 0.5;
  const cyH = H * 0.5;
  const margin = Math.min(W, H) * 0.075;
  const boundR = Math.min(W, H) * 0.38;
  const pushR = repR * 3.8;
  const pushR2 = pushR * pushR;

  for (let i = 0; i < N; i++) {
    const p = flatNodes[i];

    if (!isWarmup && pointer.down && pointer.moved) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < pushR2 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const f = (1 - d / pushR) * 2.6;
        p.fx += (dx / d) * f;
        p.fy += (dy / d) * f;
      }
    }

    if (preset === 'constricted') {
      const dx = p.x - cxW;
      const dy = p.y - cyH;
      const d = Math.hypot(dx, dy) || 1;
      if (d > boundR) {
        const pull = (d - boundR) * 0.25;
        p.fx -= (dx / d) * pull;
        p.fy -= (dy / d) * pull;
      }
    } else {
      if (p.x < margin) p.fx += (margin - p.x) * 0.14;
      else if (p.x > W - margin) p.fx -= (p.x - (W - margin)) * 0.14;
      if (p.y < margin) p.fy += (margin - p.y) * 0.14;
      else if (p.y > H - margin) p.fy -= (p.y - (H - margin)) * 0.14;
    }

    // Clamp displacement for stability
    const fMag = Math.hypot(p.fx, p.fy);
    const maxStep = repR * 0.22;
    if (fMag > maxStep) {
      p.fx = (p.fx / fMag) * maxStep;
      p.fy = (p.fy / fMag) * maxStep;
    }
    p.x += p.fx;
    p.y += p.fy;
  }

  // 4. Edge splitting (differential growth)
  let total = N;
  if (total < maxNodes) {
    const budget = isWarmup
      ? Math.max(4, Math.round(growthSpeed * 1.3))
      : Math.max(1, Math.round(growthSpeed * 0.75));
    let added = 0;

    for (let l = 0; l < loops.length && added < budget && total < maxNodes; l++) {
      const pts = loops[l].pts;
      const nextPts = [];
      const len = pts.length;

      for (let i = 0; i < len; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % len];
        nextPts.push(a);

        if (added < budget && total < maxNodes) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          // Split stretched edges or occasionally divide active edges to drive buckling
          const shouldSplit =
            d > maxEdge ||
            (d > restLen * 0.88 && Math.random() < 0.008 * growthSpeed);
          if (shouldSplit) {
            const nx = -dy / (d || 1);
            const ny = dx / (d || 1);
            const jitter = (Math.random() - 0.5) * 0.35;
            nextPts.push({
              x: (a.x + b.x) * 0.5 + nx * jitter,
              y: (a.y + b.y) * 0.5 + ny * jitter,
              fx: 0,
              fy: 0,
              age: 0,
            });
            added++;
            total++;
          }
        }
      }
      loops[l].pts = nextPts;
    }
  }
}

function buildSmoothClosedPath(pts) {
  const len = pts.length;
  if (len < 3) return;
  const last = pts[len - 1];
  const first = pts[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < len; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % len];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  // Deep velvety dark background with subtle ambient radial glow
  ctx.fillStyle = '#0a0b12';
  ctx.fillRect(0, 0, W, H);

  const bgGrad = ctx.createRadialGradient(
    W * 0.5, H * 0.5, Math.min(W, H) * 0.04,
    W * 0.5, H * 0.5, Math.max(W, H) * 0.62
  );
  bgGrad.addColorStop(0, 'rgba(244, 114, 182, 0.09)');
  bgGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.04)');
  bgGrad.addColorStop(1, 'rgba(10, 11, 18, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Constricted petri ring boundary
  if (preset === 'constricted') {
    const boundR = Math.min(W, H) * 0.38;
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, boundR + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw each organic membrane loop
  const scale = getScale();
  for (let l = 0; l < loops.length; l++) {
    const { pts, hueOffset } = loops[l];
    if (pts.length < 3) continue;

    // Bounding center for interior gradient
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const r = Math.max(20, Math.hypot(maxX - minX, maxY - minY) * 0.52);

    buildSmoothClosedPath(pts);

    // Translucent interior fill
    const fillGrad = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    const h1 = (330 + hueOffset) % 360;
    const h2 = (285 + hueOffset) % 360;
    fillGrad.addColorStop(0, `hsla(${h1}, 88%, 68%, 0.20)`);
    fillGrad.addColorStop(0.58, `hsla(${h2}, 75%, 52%, 0.11)`);
    fillGrad.addColorStop(1, `hsla(${h2}, 70%, 36%, 0.04)`);
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Soft outer depth glow
    ctx.save();
    ctx.strokeStyle = `hsla(${h1}, 92%, 68%, 0.22)`;
    ctx.lineWidth = 9 * scale;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Main luminous gradient stroke
    const strokeGrad = ctx.createLinearGradient(minX, minY, maxX, maxY);
    strokeGrad.addColorStop(0, `hsl(${(332 + hueOffset) % 360}, 92%, 74%)`);
    strokeGrad.addColorStop(0.45, `hsl(${(350 + hueOffset) % 360}, 95%, 72%)`);
    strokeGrad.addColorStop(1, `hsl(${(282 + hueOffset) % 360}, 86%, 72%)`);

    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 2.6 * scale;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Delicate inner bioluminescent core
    ctx.strokeStyle = 'rgba(255, 232, 244, 0.55)';
    ctx.lineWidth = 0.85 * scale;
    ctx.stroke();
  }

  // Subtle brush halo while dragging
  if (pointer.down && pointer.moved) {
    const pushR = getEffectiveRepel() * 3.8;
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, pushR * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function handleResize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
  if (loops.length === 0) resetWorld();
}

// Pointer interactions: click to plant ring, drag to push membrane
canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.startX = e.clientX;
  pointer.startY = e.clientY;
  pointer.moved = false;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.down) return;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if (Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) > 7) {
    pointer.moved = true;
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (pointer.down && !pointer.moved) {
    // Plant a new growing ring at click position
    const minDim = Math.min(W, H);
    const r = Math.max(16, minDim * 0.048);
    if (loops.length >= 7) loops.shift();
    loops.push(createWavyRing(e.clientX, e.clientY, r, 22, 5, 0.14, (loops.length * 24) % 90));
    updateMeta();
  }
  pointer.down = false;
  pointer.moved = false;
});

canvas.addEventListener('pointercancel', () => {
  pointer.down = false;
  pointer.moved = false;
});

// Controls
const slRepel = document.getElementById('sl-repel');
const valRepel = document.getElementById('val-repel');
slRepel.addEventListener('input', (e) => {
  baseRepel = Number(e.target.value);
  valRepel.textContent = baseRepel;
});

const slGrowth = document.getElementById('sl-growth');
const valGrowth = document.getElementById('val-growth');
slGrowth.addEventListener('input', (e) => {
  growthSpeed = Number(e.target.value);
  valGrowth.textContent = growthSpeed;
});

document.getElementById('preset-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  preset = btn.dataset.preset;
  document.querySelectorAll('#preset-chips .chip').forEach((c) => {
    c.classList.toggle('active', c === btn);
  });
  resetWorld();
});

const shell = initShell({ onReset: resetWorld, slug: 'differential-growth' });
window.addEventListener('resize', handleResize);
handleResize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 2);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) stepSim(false);
    frameCount++;
    if (frameCount % 12 === 0) updateMeta();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
