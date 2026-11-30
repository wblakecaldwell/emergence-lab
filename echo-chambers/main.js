import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let agents = [];
let links = [];

let tolerance = 0.22;
let socialPull = 0.60;
let interactRadius = 76;

let pointer = { active: false, x: 0, y: 0 };
let frameCount = 0;

// Vivid perceptual spectrum: magenta -> violet -> cyan -> amber
const STOPS = [
  [244, 63, 134],  // 0.00 magenta-rose
  [192, 132, 252], // 0.33 luminous violet
  [56, 189, 248],  // 0.66 electric cyan
  [251, 191, 36],  // 1.00 warm amber
];

function opinionColor(op) {
  const clamped = Math.max(0, Math.min(1, op));
  const scaled = clamped * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(scaled));
  const t = scaled - i;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const r = (a[0] + (b[0] - a[0]) * t) | 0;
  const g = (a[1] + (b[1] - a[1]) * t) | 0;
  const bl = (a[2] + (b[2] - a[2]) * t) | 0;
  return [r, g, bl];
}

function resize() {
  const fit = fitCanvas(canvas);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;

  const minDim = Math.min(W, H);
  interactRadius = Math.max(46, Math.min(96, minDim * 0.145));

  if (agents.length === 0) {
    resetWorld();
  } else {
    for (const a of agents) {
      a.x = Math.max(20, Math.min(W - 20, a.x));
      a.y = Math.max(20, Math.min(H - 20, a.y));
    }
  }
}

function resetWorld() {
  const count = W < 560 ? 250 : 300;
  agents = [];
  const marginX = Math.min(48, W * 0.08);
  const marginY = Math.min(48, H * 0.08);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    agents.push({
      x: marginX + Math.random() * (W - marginX * 2),
      y: marginY + Math.random() * (H - marginY * 2),
      vx: Math.cos(angle) * 0.35,
      vy: Math.sin(angle) * 0.35,
      op: Math.random(),
      r: W < 560 ? 3.2 : 4.1,
    });
  }

  // Warm up briefly so constellations and polarization are already emerging right away
  for (let k = 0; k < 24; k++) {
    step();
  }
  updateMeta();
}

function step() {
  const n = agents.length;
  const rMax = interactRadius;
  const rMax2 = rMax * rMax;
  const minDist = W < 560 ? 11 : 15;
  const opDelta = new Float32Array(n);
  const opWeight = new Float32Array(n);
  links = [];

  for (let i = 0; i < n; i++) {
    const a = agents[i];
    for (let j = i + 1; j < n; j++) {
      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > rMax2 || d2 < 0.01) continue;

      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const dOp = Math.abs(a.op - b.op);

      // Soft personal-space repulsion so clusters remain airy glowing constellations
      if (d < minDist) {
        const push = (minDist - d) * 0.018;
        a.vx -= nx * push;
        a.vy -= ny * push;
        b.vx += nx * push;
        b.vy += ny * push;
      }

      if (dOp < tolerance) {
        // Bounded-confidence opinion convergence
        const w = 1 - d / rMax;
        const diff = b.op - a.op;
        opDelta[i] += diff * w;
        opWeight[i] += w;
        opDelta[j] -= diff * w;
        opWeight[j] += w;

        // Spatial attraction toward agreeing neighbors
        if (d > minDist * 1.15) {
          const pull = socialPull * 0.016 * w;
          a.vx += nx * pull;
          a.vy += ny * pull;
          b.vx -= nx * pull;
          b.vy -= ny * pull;
        }

        // Record glowing constellation thread
        if (links.length < 900 && d < rMax * 0.85) {
          links.push(i, j, (1 - d / (rMax * 0.85)) * (1 - dOp / tolerance));
        }
      } else if (dOp > tolerance * 1.35) {
        // Mild spatial repulsion between strongly disagreeing groups
        const repel = socialPull * 0.012 * (1 - d / rMax);
        a.vx -= nx * repel;
        a.vy -= ny * repel;
        b.vx += nx * repel;
        b.vy += ny * repel;
      }
    }
  }

  // Pointer "conversational bridge" interaction
  const bridgeRadius = Math.max(65, interactRadius * 1.25);
  let bridgeMean = 0;
  let bridgeCount = 0;
  if (pointer.active) {
    for (let i = 0; i < n; i++) {
      const a = agents[i];
      const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
      if (d < bridgeRadius) {
        bridgeMean += a.op;
        bridgeCount++;
      }
    }
    if (bridgeCount > 0) bridgeMean /= bridgeCount;
  }

  const pad = Math.min(28, Math.min(W, H) * 0.06);
  const maxSp = W < 560 ? 1.25 : 1.55;

  for (let i = 0; i < n; i++) {
    const a = agents[i];

    // Apply Hegselmann-Krause style averaged opinion update
    if (opWeight[i] > 0) {
      a.op += (opDelta[i] / opWeight[i]) * 0.065;
    }

    // Bridge pull + opinion mediation under cursor
    if (pointer.active) {
      const dx = pointer.x - a.x;
      const dy = pointer.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < bridgeRadius && d > 1) {
        const f = 1 - d / bridgeRadius;
        // Swirl slightly and pull toward bridge center
        a.vx += (dx / d) * f * 0.24 - (dy / d) * f * 0.14;
        a.vy += (dy / d) * f * 0.24 + (dx / d) * f * 0.14;
        if (bridgeCount > 1) {
          a.op += (bridgeMean - a.op) * 0.08 * f;
        }
      }
    }

    a.op = Math.max(0, Math.min(1, a.op));

    // Gentle wandering motion
    a.vx += (Math.random() - 0.5) * 0.09;
    a.vy += (Math.random() - 0.5) * 0.09;

    // Soft containment inside viewport
    if (a.x < pad) a.vx += (pad - a.x) * 0.015;
    else if (a.x > W - pad) a.vx -= (a.x - (W - pad)) * 0.015;
    if (a.y < pad) a.vy += (pad - a.y) * 0.015;
    else if (a.y > H - pad) a.vy -= (a.y - (H - pad)) * 0.015;

    a.vx *= 0.94;
    a.vy *= 0.94;

    const sp = Math.hypot(a.vx, a.vy);
    if (sp > maxSp) {
      a.vx = (a.vx / sp) * maxSp;
      a.vy = (a.vy / sp) * maxSp;
    }

    a.x = Math.max(6, Math.min(W - 6, a.x + a.vx));
    a.y = Math.max(6, Math.min(H - 6, a.y + a.vy));
  }
}

function computeStats() {
  const n = agents.length;
  if (n === 0) return { clusters: 0, polarization: 0 };

  const ops = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    ops[i] = agents[i].op;
    mean += ops[i];
  }
  mean /= n;

  let variance = 0;
  for (let i = 0; i < n; i++) {
    const d = ops[i] - mean;
    variance += d * d;
  }
  const std = Math.sqrt(variance / n);
  // Normalize std (uniform [0,1] has std ~0.289, max bipolar has std ~0.50)
  const polarization = Math.min(100, Math.round((std / 0.42) * 100));

  // Count distinct opinion clusters using 1D gap clustering on sorted opinions
  ops.sort();
  let clusters = 0;
  let curSize = 1;
  const gapThresh = 0.055;
  for (let i = 1; i < n; i++) {
    if (ops[i] - ops[i - 1] > gapThresh) {
      if (curSize >= 6) clusters++;
      curSize = 1;
    } else {
      curSize++;
    }
  }
  if (curSize >= 6) clusters++;

  return { clusters: Math.max(1, clusters), polarization };
}

function updateMeta() {
  const { clusters, polarization } = computeStats();
  const label = clusters === 1 ? '1 Consensus' : `${clusters} Echo Chambers`;
  shell.setMeta(`${label} · Polarization ${polarization}% · Tolerance ${tolerance.toFixed(2)}`);
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  // Subtle dark persistence trail
  ctx.fillStyle = 'rgba(12, 14, 22, 0.36)';
  ctx.fillRect(0, 0, W, H);

  // Draw glowing constellation threads between agreeing neighbors
  ctx.lineWidth = 1;
  for (let k = 0; k < links.length; k += 3) {
    const a = agents[links[k]];
    const b = agents[links[k + 1]];
    const strength = links[k + 2];
    const [r, g, bl] = opinionColor((a.op + b.op) * 0.5);
    const alpha = Math.min(0.42, 0.08 + strength * 0.34);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Draw bridge ring if user is dragging
  if (pointer.active) {
    const bridgeRadius = Math.max(65, interactRadius * 1.25);
    const grad = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, bridgeRadius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, bridgeRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw glowing opinion nodes
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const [r, g, bl] = opinionColor(a.op);

    // Soft outer halo
    ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, 0.22)`;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Crisp luminous core
    ctx.fillStyle = `rgb(${r}, ${g}, ${bl})`;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

canvas.addEventListener('pointerdown', (e) => {
  pointer.active = true;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
});

canvas.addEventListener('pointerup', () => { pointer.active = false; });
canvas.addEventListener('pointercancel', () => { pointer.active = false; });

const slTol = document.getElementById('sl-tol');
const valTol = document.getElementById('val-tol');
slTol.addEventListener('input', (e) => {
  tolerance = Number(e.target.value);
  valTol.textContent = tolerance.toFixed(2);
  document.querySelectorAll('#preset-chips .chip').forEach((c) => c.classList.remove('active'));
  updateMeta();
});

const slPull = document.getElementById('sl-pull');
const valPull = document.getElementById('val-pull');
slPull.addEventListener('input', (e) => {
  socialPull = Number(e.target.value);
  valPull.textContent = socialPull.toFixed(2);
  document.querySelectorAll('#preset-chips .chip').forEach((c) => c.classList.remove('active'));
});

const PRESETS = {
  polarized:  { tol: 0.22, pull: 0.65 },
  consensus:  { tol: 0.42, pull: 0.50 },
  fragmented: { tol: 0.11, pull: 0.72 },
};

document.getElementById('preset-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  const p = PRESETS[btn.dataset.preset];
  if (!p) return;

  tolerance = p.tol;
  socialPull = p.pull;
  slTol.value = tolerance;
  valTol.textContent = tolerance.toFixed(2);
  slPull.value = socialPull;
  valPull.textContent = socialPull.toFixed(2);

  document.querySelectorAll('#preset-chips .chip').forEach((c) => c.classList.toggle('active', c === btn));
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
      step();
      if (frameCount % 12 === 0) updateMeta();
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
