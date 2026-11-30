import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let cells = [];
let cellCount = 120;
let waxSoftness = 1.0;
let targetRadius = 26;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  computeTargetRadius();
  if (cells.length === 0) resetWorld();
}

function computeTargetRadius() {
  const area = W * H * 0.72;
  targetRadius = Math.max(16, Math.min(44, Math.sqrt(area / (cellCount * Math.PI))));
}

function resetWorld() {
  computeTargetRadius();
  cells = [];
  const cx = W * 0.5, cy = H * 0.5;
  for (let i = 0; i < cellCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * Math.min(W, H) * 0.38;
    cells.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
      honey: 0.35 + Math.random() * 0.65,
    });
  }
}

function step() {
  const minDist = targetRadius * 2.02;
  const cx = W * 0.5, cy = H * 0.5;

  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    // Gentle inward gravity holding the hive together
    a.vx += (cx - a.x) * 0.00055;
    a.vy += (cy - a.y) * 0.00055;

    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDist * minDist && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const overlap = (minDist - d) / minDist;
        const push = overlap * 1.15;
        const nx = dx / d;
        const ny = dy / d;
        a.vx -= nx * push;
        a.vy -= ny * push;
        b.vx += nx * push;
        b.vy += ny * push;
      }
    }
  }

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    c.vx *= 0.84;
    c.vy *= 0.84;
    c.x += c.vx;
    c.y += c.vy;
    const pad = targetRadius;
    if (c.x < pad) { c.x = pad; c.vx *= -0.5; }
    if (c.x > W - pad) { c.x = W - pad; c.vx *= -0.5; }
    if (c.y < pad) { c.y = pad; c.vy *= -0.5; }
    if (c.y > H - pad) { c.y = H - pad; c.vy *= -0.5; }
  }
}

// Compute clipped Voronoi-like polygon for each cell against its immediate neighbors
function buildCellPoly(idx) {
  const c = cells[idx];
  const r = targetRadius * 1.16;
  const N = 24;
  let poly = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    poly.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
  }

  if (waxSoftness <= 0.01) return poly;

  const cutRange = targetRadius * 3.1;
  for (let j = 0; j < cells.length; j++) {
    if (j === idx) continue;
    const o = cells[j];
    const dx = o.x - c.x;
    const dy = o.y - c.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > cutRange * cutRange || d2 < 0.01) continue;

    // Half-plane perpendicular bisector shifted slightly inward for wax wall thickness
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const ny = dy / d;
    const midDist = d * 0.5 - 1.6 * waxSoftness;
    const limit = r * (1 - waxSoftness) + midDist * waxSoftness;
    const px = c.x + nx * limit;
    const py = c.y + ny * limit;

    const nextPoly = [];
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const d1 = (p1.x - px) * nx + (p1.y - py) * ny;
      const d2s = (p2.x - px) * nx + (p2.y - py) * ny;
      if (d1 <= 0) nextPoly.push(p1);
      if ((d1 <= 0 && d2s > 0) || (d1 > 0 && d2s <= 0)) {
        const t = d1 / (d1 - d2s);
        nextPoly.push({
          x: p1.x + (p2.x - p1.x) * t,
          y: p1.y + (p2.y - p1.y) * t,
        });
      }
    }
    poly = nextPoly;
    if (poly.length < 3) break;
  }
  return poly;
}

function draw() {
  ctx.fillStyle = '#140f08';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const poly = buildCellPoly(i);
    if (poly.length < 3) continue;

    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
    ctx.closePath();

    const grad = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, targetRadius * 1.15);
    const h = c.honey;
    grad.addColorStop(0, `rgb(${Math.round(255)}, ${Math.round(196 + h * 36)}, ${Math.round(52 + h * 35)})`);
    grad.addColorStop(0.75, `rgb(${Math.round(205 + h * 25)}, ${Math.round(126 + h * 25)}, 18)`);
    grad.addColorStop(1, '#7a4107');

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#ffd978';
    ctx.stroke();
  }
}

let dragging = false;
let moved = false;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  moved = false;
  disturb(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  moved = true;
  disturb(e.clientX, e.clientY);
});
window.addEventListener('pointerup', (e) => {
  if (dragging && !moved && cells.length < 260) {
    cells.push({ x: e.clientX, y: e.clientY, vx: 0, vy: 0, honey: 0.4 + Math.random() * 0.6 });
    cellCount = cells.length;
    computeTargetRadius();
    shell.setMeta(`${cells.length} cells · local equal pressure → hexagons`);
  }
  dragging = false;
});

function disturb(x, y) {
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const dx = c.x - x;
    const dy = c.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 110 * 110 && d2 > 1) {
      const d = Math.sqrt(d2);
      c.vx += (dx / d) * 3.5;
      c.vy += (dy / d) * 3.5;
    }
  }
}

document.getElementById('sl-cells').addEventListener('input', (e) => {
  cellCount = Number(e.target.value);
  document.getElementById('val-cells').textContent = cellCount;
  resetWorld();
  shell.setMeta(`${cells.length} cells · local equal pressure → hexagons`);
});
document.getElementById('sl-wax').addEventListener('input', (e) => {
  waxSoftness = Number(e.target.value) / 100;
  document.getElementById('val-wax').textContent = `${e.target.value}%`;
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 2);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
