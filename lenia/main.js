import { initShell } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const GW = 136;
const GH = 92;
const R = 7;

let grid = new Float32Array(GW * GH);
let nextGrid = new Float32Array(GW * GH);

const offCanvas = document.createElement('canvas');
offCanvas.width = GW;
offCanvas.height = GH;
const offCtx = offCanvas.getContext('2d');
const imgData = offCtx.createImageData(GW, GH);

let mu = 0.26;
let sigma = 0.062;
const dt = 0.16;

// Precompute sparse Gaussian ring kernel offsets
const kernel = [];
let kSum = 0;
for (let dy = -R; dy <= R; dy++) {
  for (let dx = -R; dx <= R; dx++) {
    const r = Math.hypot(dx, dy) / R;
    if (r <= 1 && r > 0.05) {
      const w = Math.exp(-((r - 0.5) * (r - 0.5)) / (2 * 0.18 * 0.18));
      if (w > 0.02) {
        kernel.push({ dx, dy, w });
        kSum += w;
      }
    }
  }
}
for (const k of kernel) k.w /= kSum;

function spawnOrganism(cx, cy) {
  // Asymmetric glowing cell cluster that self-organizes into pulsing, swimming Lenia microbes
  const ang = Math.random() * Math.PI * 2;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let dy = -7; dy <= 7; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      const rx = dx * ca - dy * sa;
      const ry = dx * sa + dy * ca;
      const d = Math.hypot(rx, ry);
      if (d < 7.2) {
        const core = Math.exp(-(d * d) / 14);
        const asym = 0.8 + 0.35 * (rx / 7);
        const val = Math.max(0, Math.min(1, core * asym * 1.15));
        const x = (Math.round(cx + dx) + GW) % GW;
        const y = (Math.round(cy + dy) + GH) % GH;
        grid[y * GW + x] = Math.max(grid[y * GW + x], val);
      }
    }
  }
}

function resetWorld() {
  grid.fill(0);
  const spots = [
    [GW * 0.22, GH * 0.32],
    [GW * 0.52, GH * 0.28],
    [GW * 0.78, GH * 0.42],
    [GW * 0.32, GH * 0.68],
    [GW * 0.62, GH * 0.66],
    [GW * 0.46, GH * 0.50],
  ];
  for (const [x, y] of spots) spawnOrganism(x, y);
}

function step() {
  const inv2s2 = 1 / (2 * sigma * sigma);
  const kLen = kernel.length;

  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      let u = 0;
      for (let k = 0; k < kLen; k++) {
        const ko = kernel[k];
        const nx = (x + ko.dx + GW) % GW;
        const ny = (y + ko.dy + GH) % GH;
        u += grid[ny * GW + nx] * ko.w;
      }
      const d = u - mu;
      const g = 2 * Math.exp(-(d * d) * inv2s2) - 1;
      let v = grid[y * GW + x] + dt * g;
      if (v < 0) v = 0; else if (v > 1) v = 1;
      nextGrid[y * GW + x] = v;
    }
  }
  const tmp = grid; grid = nextGrid; nextGrid = tmp;
}

function draw() {
  const data = imgData.data;
  for (let i = 0; i < GW * GH; i++) {
    const v = grid[i];
    const o = i * 4;
    // Deep indigo microscope → luminous magenta/violet → bright cyan-white nucleus
    data[o] = 8 + Math.pow(v, 0.75) * 215;
    data[o + 1] = 9 + Math.pow(v, 1.4) * 235;
    data[o + 2] = 22 + Math.pow(v, 0.55) * 233;
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

canvas.addEventListener('pointerdown', (e) => {
  const gx = (e.clientX / canvas.width) * GW;
  const gy = (e.clientY / canvas.height) * GH;
  spawnOrganism(gx, gy);
});

document.getElementById('sl-mu').addEventListener('input', (e) => {
  mu = Number(e.target.value);
  document.getElementById('val-mu').textContent = mu.toFixed(3);
});
document.getElementById('sl-sigma').addEventListener('input', (e) => {
  sigma = Number(e.target.value);
  document.getElementById('val-sigma').textContent = sigma.toFixed(3);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();
resetWorld();

function loop() {
  if (!shell.isPaused()) step();
  draw();
  requestAnimationFrame(loop);
}
loop();
