import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const FIELD_RES = 160;
const fieldCanvas = document.createElement('canvas');
fieldCanvas.width = FIELD_RES;
fieldCanvas.height = FIELD_RES;
const fieldCtx = fieldCanvas.getContext('2d');

const GRAIN_COUNT = 7000;
const gx = new Float32Array(GRAIN_COUNT);
const gy = new Float32Array(GRAIN_COUNT);
const gAmp = new Float32Array(GRAIN_COUNT);

let W = 0, H = 0, dpr = 1;
let plateSize = 400;
let plateX = 0, plateY = 0;

let modeN = 3;
let modeM = 5;
let vibAmp = 1.0;
let burstShake = 0;
let settledPct = 0;

let pointer = { active: false, nx: 0, ny: 0 };
let frameCount = 0;

function chladni(x, y) {
  const PI = Math.PI;
  const a = Math.cos(modeN * PI * x) * Math.cos(modeM * PI * y);
  const b = Math.cos(modeM * PI * x) * Math.cos(modeN * PI * y);
  // When n === m, use symmetric sum so the plate doesn't vanish identically
  return modeN === modeM ? (a + b) * 0.5 : (a - b) * 0.5;
}

function renderFieldTexture() {
  const img = fieldCtx.createImageData(FIELD_RES, FIELD_RES);
  const data = img.data;

  for (let py = 0; py < FIELD_RES; py++) {
    const ny = (py / (FIELD_RES - 1)) * 2 - 1;
    for (let px = 0; px < FIELD_RES; px++) {
      const nx = (px / (FIELD_RES - 1)) * 2 - 1;
      const v = Math.abs(chladni(nx, ny)); // 0..1
      const idx = (py * FIELD_RES + px) * 4;

      // Subtle dark brushed-slate plate with faint warm acoustic antinode glow
      const glow = Math.pow(v, 1.35);
      const radial = Math.hypot(nx, ny) * 0.7;
      const vig = Math.max(0.65, 1 - radial * 0.35);

      data[idx]     = ((18 + glow * 34) * vig) | 0;
      data[idx + 1] = ((21 + glow * 26) * vig) | 0;
      data[idx + 2] = ((33 + glow * 16) * vig) | 0;
      data[idx + 3] = 255;
    }
  }
  fieldCtx.putImageData(img, 0, 0);
}

function resize() {
  const fit = fitCanvas(canvas);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;

  const isCapture = document.documentElement.classList.contains('capture-mode');
  const scale = isCapture ? 0.90 : 0.82;
  plateSize = Math.floor(Math.min(W, H) * scale);
  plateX = Math.floor((W - plateSize) * 0.5);
  plateY = Math.floor((H - plateSize) * 0.5);
}

function scatterGrains(warmup = true) {
  for (let i = 0; i < GRAIN_COUNT; i++) {
    gx[i] = (Math.random() * 2 - 1) * 0.96;
    gy[i] = (Math.random() * 2 - 1) * 0.96;
    gAmp[i] = Math.abs(chladni(gx[i], gy[i]));
  }
  renderFieldTexture();
  if (warmup) {
    // Run enough initial settling steps so the nodal mandala is crisp within ~1 second
    for (let k = 0; k < 28; k++) {
      step();
    }
  }
  updateMeta();
}

function shakeGrains() {
  burstShake = 1.0;
  for (let i = 0; i < GRAIN_COUNT; i++) {
    gx[i] += (Math.random() - 0.5) * 0.14;
    gy[i] += (Math.random() - 0.5) * 0.14;
    if (gx[i] < -0.97) gx[i] = -0.97 + Math.random() * 0.08;
    else if (gx[i] > 0.97) gx[i] = 0.97 - Math.random() * 0.08;
    if (gy[i] < -0.97) gy[i] = -0.97 + Math.random() * 0.08;
    else if (gy[i] > 0.97) gy[i] = 0.97 - Math.random() * 0.08;
  }
  renderFieldTexture();
}

function step() {
  let settled = 0;
  const baseStep = 0.052 * vibAmp;
  const extraShake = burstShake * 0.045;
  burstShake *= 0.88;
  if (burstShake < 0.005) burstShake = 0;

  for (let i = 0; i < GRAIN_COUNT; i++) {
    let x = gx[i];
    let y = gy[i];

    const amp = Math.abs(chladni(x, y));
    gAmp[i] = amp;

    if (amp < 0.065) settled++;

    // Stochastic vibration jitter proportional to standing-wave amplitude
    // Grains on nodal lines (amp ~ 0) barely move and accumulate sharply
    const jitter = amp * baseStep + extraShake * (0.2 + amp) + 0.0007 * vibAmp;
    if (jitter > 0.0005) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * jitter;
      x += Math.cos(ang) * dist;
      y += Math.sin(ang) * dist;
    }

    // Pointer brush scatters nearby sand grains
    if (pointer.active) {
      const dx = x - pointer.nx;
      const dy = y - pointer.ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < 0.075) {
        const d = Math.sqrt(d2) + 0.001;
        const push = (1 - d / Math.sqrt(0.075)) * 0.09;
        x += (dx / d) * push + (Math.random() - 0.5) * 0.06;
        y += (dy / d) * push + (Math.random() - 0.5) * 0.06;
      }
    }

    // Keep grains inside plate boundaries
    if (x < -0.975) x = -0.975 + Math.random() * 0.04;
    else if (x > 0.975) x = 0.975 - Math.random() * 0.04;
    if (y < -0.975) y = -0.975 + Math.random() * 0.04;
    else if (y > 0.975) y = 0.975 - Math.random() * 0.04;

    gx[i] = x;
    gy[i] = y;
  }

  settledPct = Math.round((settled / GRAIN_COUNT) * 100);
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#0c0e16';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient shadow behind the metal plate
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#121520';
  ctx.fillRect(plateX, plateY, plateSize, plateSize);
  ctx.restore();

  // Draw pre-rendered acoustic standing-wave plate surface
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fieldCanvas, plateX, plateY, plateSize, plateSize);

  // Crisp metallic plate rim + center bolt hint
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(plateX + 0.5, plateY + 0.5, plateSize - 1, plateSize - 1);

  const half = plateSize * 0.5;
  const cx = plateX + half;
  const cy = plateY + half;
  const grainSize = plateSize < 320 ? 1.35 : 1.7;

  // Draw vibrating (unsettled) warm amber grains first
  ctx.fillStyle = 'rgba(217, 152, 54, 0.58)';
  for (let i = 0; i < GRAIN_COUNT; i++) {
    if (gAmp[i] >= 0.08) {
      ctx.fillRect(cx + gx[i] * half, cy + gy[i] * half, grainSize, grainSize);
    }
  }

  // Draw settled luminous golden-ivory grains on nodal lines
  ctx.fillStyle = 'rgba(254, 240, 188, 0.94)';
  for (let i = 0; i < GRAIN_COUNT; i++) {
    if (gAmp[i] < 0.08) {
      ctx.fillRect(cx + gx[i] * half, cy + gy[i] * half, grainSize, grainSize);
    }
  }

  // Subtle center resonator pin
  ctx.fillStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function updatePointer(clientX, clientY) {
  pointer.nx = ((clientX - plateX) / plateSize) * 2 - 1;
  pointer.ny = ((clientY - plateY) / plateSize) * 2 - 1;
}

function updateMeta() {
  shell.setMeta(`Mode ${modeN}:${modeM} · ${GRAIN_COUNT.toLocaleString()} grains · Settled ${settledPct}%`);
}

canvas.addEventListener('pointerdown', (e) => {
  pointer.active = true;
  updatePointer(e.clientX, e.clientY);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.active) return;
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener('pointerup', () => { pointer.active = false; });
canvas.addEventListener('pointercancel', () => { pointer.active = false; });

const slN = document.getElementById('sl-n');
const valN = document.getElementById('val-n');
const slM = document.getElementById('sl-m');
const valM = document.getElementById('val-m');
const slAmp = document.getElementById('sl-amp');
const valAmp = document.getElementById('val-amp');

function syncPresetHighlight() {
  document.querySelectorAll('#preset-chips .chip').forEach((c) => {
    const match = Number(c.dataset.n) === modeN && Number(c.dataset.m) === modeM;
    c.classList.toggle('active', match);
  });
}

slN.addEventListener('input', (e) => {
  modeN = Number(e.target.value);
  valN.textContent = modeN;
  syncPresetHighlight();
  shakeGrains();
  updateMeta();
});

slM.addEventListener('input', (e) => {
  modeM = Number(e.target.value);
  valM.textContent = modeM;
  syncPresetHighlight();
  shakeGrains();
  updateMeta();
});

slAmp.addEventListener('input', (e) => {
  vibAmp = Number(e.target.value);
  valAmp.textContent = vibAmp.toFixed(2);
});

document.getElementById('preset-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  modeN = Number(btn.dataset.n);
  modeM = Number(btn.dataset.m);
  slN.value = modeN;
  valN.textContent = modeN;
  slM.value = modeM;
  valM.textContent = modeM;
  syncPresetHighlight();
  shakeGrains();
  updateMeta();
});

const shell = initShell({ onReset: () => scatterGrains(false) });
window.addEventListener('resize', resize);
resize();
scatterGrains(true);

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 2);
  if (!shell.isPaused() && steps > 0) {
    // 2 substeps @ 60Hz (1/frame @ 120Hz) for crisp nodal crystallization
    for (let s = 0; s < steps; s++) step();
    frameCount++;
    if (frameCount % 10 === 0) updateMeta();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
