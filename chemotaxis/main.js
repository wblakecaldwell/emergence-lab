import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let scale = 1;

const BACTERIA_COUNT = 280;
const TRAIL_LEN = 18;

let sensitivity = 1.2;
let baseTumbleRate = 0.06;
let brushMode = 'sugar'; // 'sugar' | 'repel'

let sources = [];
let bacteria = [];
let simTime = 0;

let isPointerDown = false;
let lastDropX = -999;
let lastDropY = -999;

function sampleConcentration(x, y) {
  let total = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    const dx = x - s.x;
    const dy = y - s.y;
    const d2 = dx * dx + dy * dy;
    const inv2s2 = s.inv2Sigma2;
    total += s.sign * s.strength * Math.exp(-d2 * inv2s2);
  }
  return total;
}

function addSource(x, y, type) {
  const minDim = Math.min(W, H);
  const sigma = Math.max(58, Math.min(135, minDim * 0.22));
  const isSugar = type === 'sugar';
  sources.push({
    x,
    y,
    sigma,
    inv2Sigma2: 1 / (2 * sigma * sigma),
    strength: isSugar ? 1.0 : 1.15,
    sign: isSugar ? 1 : -1,
    type,
    born: simTime,
  });

  // Cap source count so the petri dish stays legible
  if (sources.length > 10) {
    sources.shift();
  }
}

function createInitialSources() {
  sources = [];
  // 3 softly glowing emerald nutrient peaks framed for both desktop and 480x300
  addSource(W * 0.3, H * 0.44, 'sugar');
  addSource(W * 0.71, H * 0.36, 'sugar');
  addSource(W * 0.56, H * 0.7, 'sugar');
}

function resetWorld() {
  simTime = 0;
  createInitialSources();
  bacteria = [];
  const baseSpeed = 1.85 * scale;

  for (let i = 0; i < BACTERIA_COUNT; i++) {
    const x = 16 + Math.random() * Math.max(10, W - 32);
    const y = 16 + Math.random() * Math.max(10, H - 32);
    const heading = Math.random() * Math.PI * 2;
    const c = sampleConcentration(x, y);
    const trail = [];
    for (let t = 0; t < TRAIL_LEN; t++) {
      trail.push(x, y);
    }
    bacteria.push({
      x,
      y,
      heading,
      speed: baseSpeed * (0.82 + Math.random() * 0.36),
      prevConc: c,
      conc: c,
      tumbleFlash: 0,
      phase: Math.random() * Math.PI * 2,
      trail,
      trailHead: 0,
    });
  }

  // Warmup so biased random walks are already visibly converging on the sugar peaks
  for (let k = 0; k < 85; k++) {
    stepSimulation();
  }
}

function resize() {
  const fitted = fitCanvas(canvas, 2);
  const prevW = W;
  const prevH = H;
  W = fitted.width;
  H = fitted.height;
  dpr = fitted.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  scale = Math.max(0.62, Math.min(1.15, Math.min(W, H) / 620));

  if (bacteria.length === 0) {
    resetWorld();
  } else if (prevW > 0 && prevH > 0) {
    const sx = W / prevW;
    const sy = H / prevH;
    const minDim = Math.min(W, H);
    for (let i = 0; i < sources.length; i++) {
      sources[i].x *= sx;
      sources[i].y *= sy;
      sources[i].sigma = Math.max(58, Math.min(135, minDim * 0.22));
      sources[i].inv2Sigma2 = 1 / (2 * sources[i].sigma * sources[i].sigma);
    }
    for (let i = 0; i < bacteria.length; i++) {
      const b = bacteria[i];
      b.x = Math.max(8, Math.min(W - 8, b.x * sx));
      b.y = Math.max(8, Math.min(H - 8, b.y * sy));
      for (let t = 0; t < TRAIL_LEN; t++) {
        b.trail[t * 2] = b.x;
        b.trail[t * 2 + 1] = b.y;
      }
    }
  }
}

function stepSimulation() {
  simTime += 0.016;
  const margin = 10;

  for (let i = 0; i < bacteria.length; i++) {
    const b = bacteria[i];

    // 1. Swim straight at constant speed along current heading (NO steering!)
    b.x += Math.cos(b.heading) * b.speed;
    b.y += Math.sin(b.heading) * b.speed;

    // Soft boundary bounce at petri dish edges
    if (b.x < margin) {
      b.x = margin;
      b.heading = Math.PI - b.heading + (Math.random() - 0.5) * 0.4;
    } else if (b.x > W - margin) {
      b.x = W - margin;
      b.heading = Math.PI - b.heading + (Math.random() - 0.5) * 0.4;
    }
    if (b.y < margin) {
      b.y = margin;
      b.heading = -b.heading + (Math.random() - 0.5) * 0.4;
    } else if (b.y > H - margin) {
      b.y = H - margin;
      b.heading = -b.heading + (Math.random() - 0.5) * 0.4;
    }

    // 2. Sample nutrient concentration and compare ONLY against previous step
    const c = sampleConcentration(b.x, b.y);
    const dc = c - b.prevConc;
    b.prevConc = c;
    b.conc = c;

    // 3. True run-and-tumble probability:
    //    dc > 0 -> dramatically lower tumble rate (long smooth runs)
    //    dc <= 0 -> elevated tumble rate (frequent random reorientation)
    let pTumble;
    if (dc > 0) {
      pTumble = Math.max(0.003, baseTumbleRate * Math.exp(-dc * sensitivity * 340));
    } else {
      const penalty = Math.min(3.2, -dc * sensitivity * 240);
      pTumble = Math.min(0.42, baseTumbleRate * (1.2 + penalty));
    }

    if (Math.random() < pTumble) {
      // Completely random new heading — zero directional steering
      b.heading = Math.random() * Math.PI * 2;
      b.tumbleFlash = 1.0;
    } else {
      b.tumbleFlash *= 0.86;
    }

    b.phase += 0.35;

    // Record trail ring buffer
    b.trailHead = (b.trailHead + 1) % TRAIL_LEN;
    b.trail[b.trailHead * 2] = b.x;
    b.trail[b.trailHead * 2 + 1] = b.y;
  }
}

function draw() {
  // Dark microscope petri dish backdrop
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  bg.addColorStop(0, '#0a161c');
  bg.addColorStop(0.6, '#060d12');
  bg.addColorStop(1, '#03060a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle concentric petri dish grid rings
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.04)';
  ctx.lineWidth = 1;
  const maxR = Math.hypot(W, H) * 0.52;
  for (let r = maxR * 0.25; r < maxR; r += maxR * 0.25) {
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Pass 1: Nutrient (emerald) and Repellent (crimson-rose) concentration gradients
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    const pulse = 1 + Math.sin(simTime * 1.8 + i * 1.7) * 0.03;
    const outerR = s.sigma * 2.35 * pulse;
    const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, outerR);

    if (s.sign > 0) {
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
      grad.addColorStop(0.28, 'rgba(16, 185, 129, 0.18)');
      grad.addColorStop(0.62, 'rgba(5, 150, 105, 0.06)');
      grad.addColorStop(1, 'rgba(5, 150, 105, 0)');
    } else {
      grad.addColorStop(0, 'rgba(244, 63, 94, 0.32)');
      grad.addColorStop(0.3, 'rgba(225, 29, 72, 0.15)');
      grad.addColorStop(0.65, 'rgba(159, 18, 57, 0.05)');
      grad.addColorStop(1, 'rgba(159, 18, 57, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle soft contour ring around each peak
    ctx.strokeStyle = s.sign > 0 ? 'rgba(110, 231, 183, 0.18)' : 'rgba(251, 113, 133, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.sigma * 0.55 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Tiny bright center droplet core
    ctx.fillStyle = s.sign > 0 ? 'rgba(167, 243, 208, 0.55)' : 'rgba(253, 164, 175, 0.55)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass 2: Fading swimming trails (shows jagged random walks vs long straight runs)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const trailWidth = Math.max(0.85, 1.1 * scale);

  for (let i = 0; i < bacteria.length; i++) {
    const b = bacteria[i];
    const inSugar = Math.max(0, Math.min(1, b.conc));
    const r = Math.round(56 + (110 - 56) * inSugar);
    const g = Math.round(189 + (242 - 189) * inSugar);
    const bl = Math.round(212 + (195 - 212) * inSugar);

    // Draw trail in 3 alpha segments for smooth fade without excessive draw calls
    const segs = 3;
    const ptsPerSeg = Math.floor((TRAIL_LEN - 1) / segs);
    for (let s = 0; s < segs; s++) {
      const startStep = s * ptsPerSeg;
      const endStep = s === segs - 1 ? TRAIL_LEN - 1 : (s + 1) * ptsPerSeg;
      const alpha = (0.05 + (s / segs) * 0.22) * (0.7 + inSugar * 0.45);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = trailWidth;
      ctx.beginPath();
      for (let k = startStep; k <= endStep; k++) {
        const idx = ((b.trailHead + 1 + k) % TRAIL_LEN) * 2;
        const px = b.trail[idx];
        const py = b.trail[idx + 1];
        if (k === startStep) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pass 3: Luminous rod-shaped E. coli bacteria + subtle undulating flagella
  const rodHalfLen = 3.9 * scale;
  const rodThick = Math.max(1.8, 2.5 * scale);
  ctx.save();
  ctx.lineCap = 'round';

  for (let i = 0; i < bacteria.length; i++) {
    const b = bacteria[i];
    const cosH = Math.cos(b.heading);
    const sinH = Math.sin(b.heading);
    const inSugar = Math.max(0, Math.min(1, b.conc));
    const flash = b.tumbleFlash;

    // Subtle tiny undulating flagellum tail behind the rod
    const tailBaseX = b.x - cosH * rodHalfLen;
    const tailBaseY = b.y - sinH * rodHalfLen;
    const wag = Math.sin(b.phase) * 2.1 * scale;
    const tailTipX = tailBaseX - cosH * (4.2 * scale) - sinH * wag;
    const tailTipY = tailBaseY - sinH * (4.2 * scale) + cosH * wag;

    ctx.strokeStyle = `rgba(94, 234, 212, ${0.22 + inSugar * 0.2})`;
    ctx.lineWidth = Math.max(0.7, 0.9 * scale);
    ctx.beginPath();
    ctx.moveTo(tailBaseX, tailBaseY);
    ctx.lineTo(tailTipX, tailTipY);
    ctx.stroke();

    // Capsule rod body
    const cr = Math.round(100 + inSugar * 85 + flash * 70);
    const cg = Math.round(225 + inSugar * 25 + flash * 15);
    const cb = Math.round(210 + (1 - inSugar) * 35 + flash * 30);
    ctx.strokeStyle = `rgb(${Math.min(255, cr)}, ${Math.min(255, cg)}, ${Math.min(255, cb)})`;
    ctx.lineWidth = rodThick;
    ctx.beginPath();
    ctx.moveTo(b.x - cosH * rodHalfLen, b.y - sinH * rodHalfLen);
    ctx.lineTo(b.x + cosH * rodHalfLen, b.y + sinH * rodHalfLen);
    ctx.stroke();
  }
  ctx.restore();
}

// Pointer interaction: click or drag to place sugar drops or repellents
canvas.addEventListener('pointerdown', (e) => {
  isPointerDown = true;
  lastDropX = e.clientX;
  lastDropY = e.clientY;
  addSource(e.clientX, e.clientY, brushMode);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isPointerDown) return;
  const dx = e.clientX - lastDropX;
  const dy = e.clientY - lastDropY;
  if (dx * dx + dy * dy > 55 * 55) {
    lastDropX = e.clientX;
    lastDropY = e.clientY;
    addSource(e.clientX, e.clientY, brushMode);
  }
});

canvas.addEventListener('pointerup', () => {
  isPointerDown = false;
});
canvas.addEventListener('pointercancel', () => {
  isPointerDown = false;
});

// Controls
document.getElementById('sl-sens').addEventListener('input', (e) => {
  sensitivity = Number(e.target.value);
  document.getElementById('val-sens').textContent = `${sensitivity.toFixed(1)}×`;
});

document.getElementById('sl-tumble').addEventListener('input', (e) => {
  baseTumbleRate = Number(e.target.value);
  document.getElementById('val-tumble').textContent = baseTumbleRate.toFixed(2);
});

const chipSugar = document.getElementById('chip-sugar');
const chipRepel = document.getElementById('chip-repel');
chipSugar.addEventListener('click', () => {
  brushMode = 'sugar';
  chipSugar.classList.add('active');
  chipRepel.classList.remove('active');
});
chipRepel.addEventListener('click', () => {
  brushMode = 'repel';
  chipRepel.classList.add('active');
  chipSugar.classList.remove('active');
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) stepSimulation();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
