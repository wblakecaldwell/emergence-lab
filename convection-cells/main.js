import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const off = document.createElement('canvas');
const offCtx = off.getContext('2d');

let W = 0, H = 0, dpr = 1;
let NX = 128, NY = 72;
let imgData = null;

// Boussinesq fluid fields
let u, v, uTmp, vTmp;
let temp, tempTmp;
let p, pTmp, div;

// Tracer streamline particles
const TRACER_COUNT = 600;
let tracers = [];

// Control parameters
let buoyancy = 1.65;
let thermalDiff = 0.025;
let viscosity = 0.020;
let brushMode = 'heat';

// Thermal colormap LUT (deep indigo -> cobalt -> crimson -> molten orange -> white-hot gold)
const LUT = buildLUT([
  [0.00, 6, 11, 30],
  [0.24, 18, 42, 96],
  [0.44, 48, 42, 84],
  [0.62, 168, 44, 24],
  [0.78, 249, 115, 22],
  [0.92, 253, 224, 71],
  [1.00, 255, 251, 235],
]);

function buildLUT(stops) {
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0], s1 = stops[stops.length - 1];
    for (let k = 0; k < stops.length - 1; k++) {
      if (t >= stops[k][0] && t <= stops[k + 1][0]) {
        s0 = stops[k];
        s1 = stops[k + 1];
        break;
      }
    }
    const uFrac = (t - s0[0]) / Math.max(1e-6, s1[0] - s0[0]);
    lut[i * 3] = Math.round(s0[1] + (s1[1] - s0[1]) * uFrac);
    lut[i * 3 + 1] = Math.round(s0[2] + (s1[2] - s0[2]) * uFrac);
    lut[i * 3 + 2] = Math.round(s0[3] + (s1[3] - s0[3]) * uFrac);
  }
  return lut;
}

function allocGrid() {
  const aspect = Math.max(0.8, Math.min(2.3, W / Math.max(1, H)));
  const targetCells = 9200; // ~128x72
  NX = Math.max(88, Math.min(152, Math.round(Math.sqrt(targetCells * aspect))));
  NY = Math.max(58, Math.min(96, Math.round(NX / aspect)));
  off.width = NX;
  off.height = NY;
  imgData = offCtx.createImageData(NX, NY);

  const n = NX * NY;
  u = new Float32Array(n);
  v = new Float32Array(n);
  uTmp = new Float32Array(n);
  vTmp = new Float32Array(n);
  temp = new Float32Array(n);
  tempTmp = new Float32Array(n);
  p = new Float32Array(n);
  pTmp = new Float32Array(n);
  div = new Float32Array(n);
}

function initTracers() {
  tracers = [];
  for (let i = 0; i < TRACER_COUNT; i++) {
    const x = 1 + Math.random() * (NX - 2);
    const y = 1 + Math.random() * (NY - 2);
    tracers.push({ x, y, px: x, py: y, age: Math.random() * 140 });
  }
}

function resetWorld() {
  if (!temp) allocGrid();
  u.fill(0);
  v.fill(0);
  p.fill(0);

  // Start with unstable thermal stratification + gentle seeded plume perturbations
  for (let y = 0; y < NY; y++) {
    const ty = y / (NY - 1);
    const row = y * NX;
    for (let x = 0; x < NX; x++) {
      const tx = x / NX;
      const perturb = Math.sin(tx * Math.PI * 6) * 0.14 * Math.sin(ty * Math.PI)
        + (Math.random() - 0.5) * 0.08 * Math.sin(ty * Math.PI);
      // Warm bottom boundary layer
      let tVal = Math.pow(ty, 1.35) + perturb;
      if (y >= NY - 3) tVal = 1.0;
      else if (y <= 1) tVal = 0.0;
      temp[row + x] = Math.max(0, Math.min(1, tVal));
    }
  }

  initTracers();
  // Warm up ~45 steps so rising molten plumes & curling rolls are already vivid on frame 1
  for (let s = 0; s < 45; s++) stepFluid(0.14);
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);

  const aspect = Math.max(0.8, Math.min(2.3, W / Math.max(1, H)));
  const newNX = Math.max(88, Math.min(152, Math.round(Math.sqrt(9200 * aspect))));
  const newNY = Math.max(58, Math.min(96, Math.round(newNX / aspect)));
  if (!temp || Math.abs(newNX - NX) > 10 || Math.abs(newNY - NY) > 10) {
    allocGrid();
    resetWorld();
  }
}

function applyBoundaries() {
  // Solid no-penetration walls on all 4 sides + heated bottom / cooled top plates
  for (let x = 0; x < NX; x++) {
    u[x] = u[NX + x] * 0.6;
    v[x] = 0;
    temp[x] = 0.0;

    const bot = (NY - 1) * NX + x;
    const botM = (NY - 2) * NX + x;
    u[bot] = u[botM] * 0.6;
    v[bot] = 0;
    // Slight shimmer on bottom heater triggers natural buoyant plumes
    temp[bot] = 1.0;
    temp[botM] = Math.min(1.0, temp[botM] * 0.82 + 0.18 + (Math.random() - 0.45) * 0.012);
    temp[NX + x] = Math.max(0.0, temp[NX + x] * 0.85);
  }
  for (let y = 0; y < NY; y++) {
    const row = y * NX;
    u[row] = 0;
    v[row] = v[row + 1] * 0.8;
    temp[row] = temp[row + 1];

    u[row + NX - 1] = 0;
    v[row + NX - 1] = v[row + NX - 2] * 0.8;
    temp[row + NX - 1] = temp[row + NX - 2];
  }
}

function diffuse(dst, src, rate, iters) {
  const a = rate;
  const inv = 1 / (1 + 4 * a);
  dst.set(src);
  for (let k = 0; k < iters; k++) {
    for (let y = 1; y < NY - 1; y++) {
      const row = y * NX;
      for (let x = 1; x < NX - 1; x++) {
        const i = row + x;
        dst[i] = (src[i] + a * (dst[i - 1] + dst[i + 1] + dst[i - NX] + dst[i + NX])) * inv;
      }
    }
  }
}

function project(iters) {
  // Compute divergence
  for (let y = 1; y < NY - 1; y++) {
    const row = y * NX;
    for (let x = 1; x < NX - 1; x++) {
      const i = row + x;
      div[i] = -0.5 * (u[i + 1] - u[i - 1] + v[i + NX] - v[i - NX]);
    }
  }

  // Jacobi pressure solver
  for (let k = 0; k < iters; k++) {
    for (let y = 1; y < NY - 1; y++) {
      const row = y * NX;
      for (let x = 1; x < NX - 1; x++) {
        const i = row + x;
        pTmp[i] = 0.25 * (div[i] + p[i - 1] + p[i + 1] + p[i - NX] + p[i + NX]);
      }
    }
    // Zero-gradient pressure boundaries
    for (let x = 0; x < NX; x++) {
      pTmp[x] = pTmp[NX + x];
      pTmp[(NY - 1) * NX + x] = pTmp[(NY - 2) * NX + x];
    }
    for (let y = 0; y < NY; y++) {
      const row = y * NX;
      pTmp[row] = pTmp[row + 1];
      pTmp[row + NX - 1] = pTmp[row + NX - 2];
    }
    const swap = p; p = pTmp; pTmp = swap;
  }

  // Subtract pressure gradient
  for (let y = 1; y < NY - 1; y++) {
    const row = y * NX;
    for (let x = 1; x < NX - 1; x++) {
      const i = row + x;
      u[i] -= 0.5 * (p[i + 1] - p[i - 1]);
      v[i] -= 0.5 * (p[i + NX] - p[i - NX]);
    }
  }
  applyBoundaries();
}

function advect(dst, src, velU, velV, dt) {
  const maxX = NX - 1.501;
  const maxY = NY - 1.501;
  for (let y = 1; y < NY - 1; y++) {
    const row = y * NX;
    for (let x = 1; x < NX - 1; x++) {
      const i = row + x;
      let gx = x - dt * velU[i];
      let gy = y - dt * velV[i];
      if (gx < 0.5) gx = 0.5; else if (gx > maxX) gx = maxX;
      if (gy < 0.5) gy = 0.5; else if (gy > maxY) gy = maxY;

      const x0 = gx | 0;
      const y0 = gy | 0;
      const sx = gx - x0;
      const sy = gy - y0;
      const r0 = y0 * NX + x0;
      const r1 = r0 + NX;

      const v0 = src[r0] * (1 - sx) + src[r0 + 1] * sx;
      const v1 = src[r1] * (1 - sx) + src[r1 + 1] * sx;
      dst[i] = v0 * (1 - sy) + v1 * sy;
    }
  }
}

function sampleField(field, gx, gy) {
  const x = Math.max(0.5, Math.min(NX - 1.501, gx));
  const y = Math.max(0.5, Math.min(NY - 1.501, gy));
  const x0 = x | 0;
  const y0 = y | 0;
  const sx = x - x0;
  const sy = y - y0;
  const r0 = y0 * NX + x0;
  const r1 = r0 + NX;
  return (field[r0] * (1 - sx) + field[r0 + 1] * sx) * (1 - sy)
       + (field[r1] * (1 - sx) + field[r1 + 1] * sx) * sy;
}

function stepFluid(dt) {
  // 1. Boussinesq buoyancy force (hot fluid rises: negative y velocity)
  const bForce = buoyancy * dt * 2.4;
  for (let y = 1; y < NY - 1; y++) {
    const row = y * NX;
    for (let x = 1; x < NX - 1; x++) {
      const i = row + x;
      v[i] -= bForce * (temp[i] - 0.5);
    }
  }

  // 2. Viscous diffusion
  if (viscosity > 0.0005) {
    diffuse(uTmp, u, viscosity * dt * 4.0, 3);
    diffuse(vTmp, v, viscosity * dt * 4.0, 3);
    let sw = u; u = uTmp; uTmp = sw;
    sw = v; v = vTmp; vTmp = sw;
  }

  // 3. Projection
  applyBoundaries();
  project(16);

  // 4. Semi-Lagrangian velocity self-advection + mild velocity cap
  advect(uTmp, u, u, v, dt);
  advect(vTmp, v, u, v, dt);
  let sw = u; u = uTmp; uTmp = sw;
  sw = v; v = vTmp; vTmp = sw;

  const n = NX * NY;
  for (let i = 0; i < n; i++) {
    if (u[i] > 6) u[i] = 6; else if (u[i] < -6) u[i] = -6;
    if (v[i] > 6) v[i] = 6; else if (v[i] < -6) v[i] = -6;
  }

  applyBoundaries();
  project(12);

  // 5. Thermal diffusion + advection
  if (thermalDiff > 0.0005) {
    diffuse(tempTmp, temp, thermalDiff * dt * 3.5, 3);
    sw = temp; temp = tempTmp; tempTmp = sw;
  }
  advect(tempTmp, temp, u, v, dt);
  sw = temp; temp = tempTmp; tempTmp = sw;
  applyBoundaries();

  // 6. Advect tracer streamline particles
  for (let i = 0; i < tracers.length; i++) {
    const tr = tracers[i];
    tr.px = tr.x;
    tr.py = tr.y;
    const vx = sampleField(u, tr.x, tr.y);
    const vy = sampleField(v, tr.x, tr.y);
    tr.x += vx * dt * 1.15;
    tr.y += vy * dt * 1.15;
    tr.age += 1;

    if (tr.x < 1 || tr.x > NX - 2 || tr.y < 1 || tr.y > NY - 2 || tr.age > 150) {
      tr.x = 1 + Math.random() * (NX - 2);
      tr.y = 1 + Math.random() * (NY - 2);
      tr.px = tr.x;
      tr.py = tr.y;
      tr.age = 0;
    }
  }
}

function draw() {
  const data = imgData.data;
  const n = NX * NY;
  let speedSum = 0;

  for (let i = 0; i < n; i++) {
    const p4 = i * 4;
    let t = temp[i];
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const ci = (t * 255) | 0;
    data[p4] = LUT[ci * 3];
    data[p4 + 1] = LUT[ci * 3 + 1];
    data[p4 + 2] = LUT[ci * 3 + 2];
    data[p4 + 3] = 255;
    speedSum += Math.hypot(u[i], v[i]);
  }

  offCtx.putImageData(imgData, 0, 0);

  ctx.save();
  ctx.scale(dpr, dpr);

  // Smooth upscaled thermal field
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, 0, W, H);

  // Delicate flowing tracer streamlines riding the convection rolls
  const sx = W / NX;
  const sy = H / NY;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.25;
  for (let i = 0; i < tracers.length; i++) {
    const tr = tracers[i];
    const dx = tr.x - tr.px;
    const dy = tr.y - tr.py;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.008 || dist > 4) continue;
    const lifeAlpha = Math.sin(Math.min(1, tr.age / 150) * Math.PI);
    const alpha = Math.min(0.52, lifeAlpha * (0.14 + dist * 0.95));
    const localT = sampleField(temp, tr.x, tr.y);
    ctx.strokeStyle = localT > 0.55
      ? `rgba(255, 248, 220, ${alpha})`
      : `rgba(186, 230, 253, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(tr.px * sx, tr.py * sy);
    ctx.lineTo((tr.x + dx * 2.2) * sx, (tr.y + dy * 2.2) * sy);
    ctx.stroke();
  }

  // Subtle top cold plate & bottom hot plate indicator glow
  const botGlow = ctx.createLinearGradient(0, H - 10, 0, H);
  botGlow.addColorStop(0, 'rgba(249, 115, 22, 0)');
  botGlow.addColorStop(1, 'rgba(254, 215, 170, 0.55)');
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, H - 10, W, 10);

  const topGlow = ctx.createLinearGradient(0, 0, 0, 8);
  topGlow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  topGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, 8);

  ctx.restore();
  return speedSum / n;
}

// Interactive brush: Heat, Cool, or Stir
let dragging = false;
let prevGx = -1, prevGy = -1;

function pointerToGrid(e) {
  const rect = canvas.getBoundingClientRect();
  const gx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * NX;
  const gy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * NY;
  return [Math.max(1, Math.min(NX - 2, gx)), Math.max(1, Math.min(NY - 2, gy))];
}

function applyBrush(gx, gy) {
  const dvx = prevGx >= 0 ? (gx - prevGx) * 1.4 : 0;
  const dvy = prevGy >= 0 ? (gy - prevGy) * 1.4 : 0;
  const rad = brushMode === 'stir' ? 6 : 5;
  const r2 = rad * rad;

  for (let dy = -rad; dy <= rad; dy++) {
    const y = Math.round(gy + dy);
    if (y <= 0 || y >= NY - 1) continue;
    for (let dx = -rad; dx <= rad; dx++) {
      const x = Math.round(gx + dx);
      if (x <= 0 || x >= NX - 1) continue;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const w = 1 - Math.sqrt(d2) / rad;
      const idx = y * NX + x;
      if (brushMode === 'heat') {
        temp[idx] = Math.min(1.0, temp[idx] + 0.55 * w);
        v[idx] -= 0.45 * w;
      } else if (brushMode === 'cool') {
        temp[idx] = Math.max(0.0, temp[idx] - 0.55 * w);
        v[idx] += 0.45 * w;
      } else {
        u[idx] += dvx * w * 1.8;
        v[idx] += dvy * w * 1.8;
      }
    }
  }
  prevGx = gx;
  prevGy = gy;
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  prevGx = -1;
  prevGy = -1;
  const [gx, gy] = pointerToGrid(e);
  applyBrush(gx, gy);
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const [gx, gy] = pointerToGrid(e);
  applyBrush(gx, gy);
});
window.addEventListener('pointerup', () => {
  dragging = false;
  prevGx = -1;
  prevGy = -1;
});

// Controls
document.getElementById('sl-buoy').addEventListener('input', (e) => {
  buoyancy = Number(e.target.value);
  document.getElementById('val-buoy').textContent = buoyancy.toFixed(2);
});
document.getElementById('sl-diff').addEventListener('input', (e) => {
  thermalDiff = Number(e.target.value);
  document.getElementById('val-diff').textContent = thermalDiff.toFixed(3);
});
document.getElementById('sl-visc').addEventListener('input', (e) => {
  viscosity = Number(e.target.value);
  document.getElementById('val-visc').textContent = viscosity.toFixed(3);
});

document.querySelectorAll('#brush-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#brush-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    brushMode = btn.dataset.brush;
  });
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) stepFluid(0.14);
  }
  const avgSpeed = draw();

  if (++frame % 15 === 0) {
    // Effective dimensionless Rayleigh-like ratio for live HUD telemetry
    const ra = Math.round((buoyancy * 1000) / Math.max(0.0002, thermalDiff * viscosity * 100));
    shell.setMeta(`${NX}×${NY} fluid · Ra ~ ${ra.toLocaleString()} · flow ${avgSpeed.toFixed(2)}`);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
