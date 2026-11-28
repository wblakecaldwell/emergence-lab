import { initShell } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let nodes = [];
let attractors = [];
let shape = 'leaf';

const INFLUENCE_DIST = 110;
const KILL_DIST = 12;
const STEP_LEN = 5.5;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  resetWorld();
}

function resetWorld() {
  nodes = [];
  attractors = [];
  const cx = W * 0.5;
  const cy = H * 0.5;
  const s = Math.min(W, H) * 0.4;

  if (shape === 'leaf') {
    nodes.push({ x: cx, y: cy + s * 0.96, parent: -1, thickness: 1 });
    for (let i = 0; i < 650; i++) {
      const u = Math.random() * 2 - 1; // -1..1 vertical
      const maxW = Math.pow(Math.cos(u * Math.PI * 0.5), 0.72) * s * 0.78 * (1 - u * 0.25);
      const x = cx + (Math.random() * 2 - 1) * maxW;
      const y = cy + u * s * 0.92;
      attractors.push({ x, y });
    }
  } else if (shape === 'canopy') {
    nodes.push({ x: cx, y: H * 0.9, parent: -1, thickness: 1 });
    for (let i = 0; i < 620; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * s * 0.92;
      attractors.push({ x: cx + Math.cos(a) * r * 1.15, y: cy - s * 0.14 + Math.sin(a) * r * 0.72 });
    }
  } else {
    nodes.push({ x: cx, y: cy, parent: -1, thickness: 1 });
    for (let i = 0; i < 680; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 18 + Math.sqrt(Math.random()) * s * 1.02;
      attractors.push({ x: cx + Math.cos(a) * r * 1.15, y: cy + Math.sin(a) * r });
    }
  }
}

function step() {
  if (attractors.length === 0 || nodes.length > 2600) return;

  const pullX = new Float32Array(nodes.length);
  const pullY = new Float32Array(nodes.length);
  const pullCount = new Uint16Array(nodes.length);

  const inf2 = INFLUENCE_DIST * INFLUENCE_DIST;
  const kill2 = KILL_DIST * KILL_DIST;

  for (let i = attractors.length - 1; i >= 0; i--) {
    const a = attractors[i];
    let bestIdx = -1;
    let bestD2 = inf2;
    for (let j = 0; j < nodes.length; j++) {
      const n = nodes[j];
      const dx = a.x - n.x;
      const dy = a.y - n.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < kill2) {
        bestIdx = -2;
        break;
      }
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = j;
      }
    }
    if (bestIdx === -2) {
      attractors.splice(i, 1);
    } else if (bestIdx >= 0) {
      const n = nodes[bestIdx];
      const d = Math.sqrt(bestD2);
      pullX[bestIdx] += (a.x - n.x) / d;
      pullY[bestIdx] += (a.y - n.y) / d;
      pullCount[bestIdx]++;
    }
  }

  let added = 0;
  const prevLen = nodes.length;
  for (let i = 0; i < prevLen; i++) {
    if (pullCount[i] > 0) {
      const px = pullX[i] / pullCount[i];
      const py = pullY[i] / pullCount[i];
      const len = Math.hypot(px, py) || 1;
      const nx = nodes[i].x + (px / len) * STEP_LEN;
      const ny = nodes[i].y + (py / len) * STEP_LEN;
      nodes.push({ x: nx, y: ny, parent: i, thickness: 1 });
      added++;
    }
  }

  // Recompute Murray's law vein thickness bottom-up
  if (added > 0) {
    for (let i = 0; i < nodes.length; i++) nodes[i].thickness = 1;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const p = nodes[i].parent;
      if (p >= 0) {
        nodes[p].thickness += nodes[i].thickness * 0.48;
      }
    }
  }
}

function draw() {
  ctx.fillStyle = '#0a120d';
  ctx.fillRect(0, 0, W, H);

  // Subtle unconsumed nutrient buds
  ctx.fillStyle = 'rgba(134, 239, 172, 0.24)';
  for (let i = 0; i < attractors.length; i++) {
    const a = attractors[i];
    ctx.fillRect(a.x - 1, a.y - 1, 2.2, 2.2);
  }

  // Draw vascular branches
  ctx.lineCap = 'round';
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const p = nodes[n.parent];
    const w = Math.min(7, 0.75 + Math.pow(n.thickness, 0.34) * 0.85);
    ctx.lineWidth = w;
    ctx.strokeStyle = w > 2.8 ? '#86efac' : w > 1.6 ? '#4ade80' : '#22c55e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(n.x, n.y);
    ctx.stroke();
  }
}

let down = false;
function sprinkle(e) {
  for (let k = 0; k < 5; k++) {
    attractors.push({
      x: e.clientX + (Math.random() - 0.5) * 44,
      y: e.clientY + (Math.random() - 0.5) * 44,
    });
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; sprinkle(e); });
window.addEventListener('pointermove', (e) => { if (down) sprinkle(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#shape-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#shape-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    shape = btn.dataset.shape;
    resetWorld();
  });
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
function loop() {
  if (!shell.isPaused()) {
    step();
    if (++frame % 12 === 0) {
      shell.setMeta(`${nodes.length} vein segments · ${attractors.length} nutrient buds`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
loop();
