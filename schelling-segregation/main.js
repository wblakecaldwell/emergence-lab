import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let cols = 72, rows = 48;
let cellSize = 14;
let offsetX = 0, offsetY = 0;

let tolerance = 0.38;
let emptyRatio = 0.15;
let groupCount = 2;

let grid = new Uint8Array(0);
let pulse = new Float32Array(0);
let unhappyMask = new Uint8Array(0);

let lastHappiness = 0;
let lastSegregation = 0;
let frameCount = 0;
let dragging = false;

const COLORS = [
  null,
  { fill: '#fb7185', glow: '#fda4af' }, // Coral
  { fill: '#38bdf8', glow: '#7dd3fc' }, // Cyan
  { fill: '#fbbf24', glow: '#fde68a' }, // Gold
];

function resize() {
  const fit = fitCanvas(canvas);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;

  cellSize = Math.max(8, Math.min(20, Math.floor(Math.min(W / 64, H / 42))));
  const padX = W < 540 ? 12 : 28;
  const padY = W < 540 ? 12 : 28;
  cols = Math.max(24, Math.floor((W - padX * 2) / cellSize));
  rows = Math.max(16, Math.floor((H - padY * 2) / cellSize));
  offsetX = Math.floor((W - cols * cellSize) * 0.5);
  offsetY = Math.floor((H - rows * cellSize) * 0.5);

  resetWorld();
}

function resetWorld() {
  const total = cols * rows;
  grid = new Uint8Array(total);
  pulse = new Float32Array(total);
  unhappyMask = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    if (Math.random() < emptyRatio) {
      grid[i] = 0;
    } else {
      grid[i] = 1 + Math.floor(Math.random() * groupCount);
    }
  }

  // Run a few initial steps so structure begins forming immediately
  for (let k = 0; k < 6; k++) {
    step(true);
  }
  updateMeta();
}

function evaluateStats() {
  const total = cols * rows;
  let agents = 0;
  let happy = 0;
  let segSum = 0;
  let segCount = 0;
  const unhappyList = [];
  const emptyList = [];

  for (let r = 0; r < rows; r++) {
    const rUp = (r === 0 ? rows - 1 : r - 1) * cols;
    const rMid = r * cols;
    const rDn = (r === rows - 1 ? 0 : r + 1) * cols;

    for (let c = 0; c < cols; c++) {
      const idx = rMid + c;
      const g = grid[idx];
      if (g === 0) {
        emptyList.push(idx);
        unhappyMask[idx] = 0;
        continue;
      }

      const cL = c === 0 ? cols - 1 : c - 1;
      const cR = c === cols - 1 ? 0 : c + 1;

      let same = 0;
      let occ = 0;

      const n0 = grid[rUp + cL]; if (n0) { occ++; if (n0 === g) same++; }
      const n1 = grid[rUp + c];  if (n1) { occ++; if (n1 === g) same++; }
      const n2 = grid[rUp + cR]; if (n2) { occ++; if (n2 === g) same++; }
      const n3 = grid[rMid + cL]; if (n3) { occ++; if (n3 === g) same++; }
      const n4 = grid[rMid + cR]; if (n4) { occ++; if (n4 === g) same++; }
      const n5 = grid[rDn + cL]; if (n5) { occ++; if (n5 === g) same++; }
      const n6 = grid[rDn + c];  if (n6) { occ++; if (n6 === g) same++; }
      const n7 = grid[rDn + cR]; if (n7) { occ++; if (n7 === g) same++; }

      agents++;
      if (occ > 0) {
        const frac = same / occ;
        segSum += frac;
        segCount++;
        if (frac >= tolerance) {
          happy++;
          unhappyMask[idx] = 0;
        } else {
          unhappyMask[idx] = 1;
          unhappyList.push(idx);
        }
      } else {
        happy++;
        unhappyMask[idx] = 0;
      }
    }
  }

  lastHappiness = agents > 0 ? Math.round((happy / agents) * 100) : 100;
  lastSegregation = segCount > 0 ? Math.round((segSum / segCount) * 100) : 0;

  return { unhappyList, emptyList };
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function step(silent = false) {
  const total = cols * rows;
  if (!silent) {
    for (let i = 0; i < total; i++) {
      if (pulse[i] > 0.01) pulse[i] *= 0.86;
      else pulse[i] = 0;
    }
  }

  const { unhappyList, emptyList } = evaluateStats();
  if (unhappyList.length === 0 || emptyList.length === 0) return;

  shuffleInPlace(unhappyList);
  shuffleInPlace(emptyList);

  const maxMoves = Math.min(
    unhappyList.length,
    emptyList.length,
    Math.max(18, Math.ceil(unhappyList.length * 0.24))
  );

  for (let i = 0; i < maxMoves; i++) {
    const from = unhappyList[i];
    const to = emptyList[i];
    grid[to] = grid[from];
    grid[from] = 0;
    unhappyMask[from] = 0;
    if (!silent) {
      pulse[to] = 1.0;
    }
  }
}

function drawRoundedTile(x, y, size, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + size - radius, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + radius);
  ctx.lineTo(x + size, y + size - radius);
  ctx.quadraticCurveTo(x + size, y + size, x + size - radius, y + size);
  ctx.lineTo(x + radius, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#0c0e16';
  ctx.fillRect(0, 0, W, H);

  // Subtle board frame
  const boardW = cols * cellSize;
  const boardH = rows * cellSize;
  ctx.fillStyle = 'rgba(18, 22, 34, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  drawRoundedTile(offsetX - 6, offsetY - 6, boardW + 12, 10);
  ctx.fill();
  ctx.stroke();

  const gap = cellSize >= 12 ? 2 : 1;
  const tile = cellSize - gap;
  const radius = Math.max(1.5, Math.min(4, tile * 0.24));
  const shimmer = 0.55 + 0.45 * Math.sin(frameCount * 0.14);

  for (let r = 0; r < rows; r++) {
    const py = offsetY + r * cellSize + gap * 0.5;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const idx = rowOff + c;
      const g = grid[idx];
      const px = offsetX + c * cellSize + gap * 0.5;

      if (g === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
        drawRoundedTile(px, py, tile, radius);
        ctx.fill();
        continue;
      }

      const col = COLORS[g];
      const p = pulse[idx];
      const isUnhappy = unhappyMask[idx] === 1;

      ctx.fillStyle = col.fill;
      drawRoundedTile(px, py, tile, radius);
      ctx.fill();

      // Subtle bright pulse on movers and unhappy agents
      if (p > 0.05 || isUnhappy) {
        const alpha = Math.min(0.85, p * 0.65 + (isUnhappy ? 0.28 * shimmer : 0));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        const inset = tile * 0.18;
        drawRoundedTile(px + inset, py + inset, tile - inset * 2, Math.max(1, radius * 0.6));
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

function scrambleAt(clientX, clientY) {
  const gx = Math.floor((clientX - offsetX) / cellSize);
  const gy = Math.floor((clientY - offsetY) / cellSize);
  const rad = Math.max(4, Math.round(Math.min(cols, rows) * 0.11));
  const r2 = rad * rad;

  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const c = (gx + dx + cols) % cols;
      const r = (gy + dy + rows) % rows;
      const idx = r * cols + c;
      if (Math.random() < emptyRatio) {
        grid[idx] = 0;
        pulse[idx] = 0;
      } else {
        grid[idx] = 1 + Math.floor(Math.random() * groupCount);
        pulse[idx] = 0.95;
      }
    }
  }
}

function updateMeta() {
  shell.setMeta(`Tolerance ${Math.round(tolerance * 100)}% · Happiness ${lastHappiness}% · Segregation ${lastSegregation}%`);
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
  scrambleAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  scrambleAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });

const slTol = document.getElementById('sl-tol');
const valTol = document.getElementById('val-tol');
slTol.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  tolerance = pct / 100;
  valTol.textContent = `${pct}%`;
  updateMeta();
});

const slEmpty = document.getElementById('sl-empty');
const valEmpty = document.getElementById('val-empty');
slEmpty.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  emptyRatio = pct / 100;
  valEmpty.textContent = `${pct}%`;
  resetWorld();
});

document.getElementById('group-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  groupCount = Number(btn.dataset.groups);
  document.querySelectorAll('#group-chips .chip').forEach((c) => c.classList.toggle('active', c === btn));
  resetWorld();
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) {
      frameCount++;
      step(false);
      if (frameCount % 6 === 0) updateMeta();
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
