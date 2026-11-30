import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let A, B, nA, nB;
let offCanvas, offCtx, imgData;

const PRESETS = {
  coral:   { f: 0.0545, k: 0.062 },
  spots:   { f: 0.035,  k: 0.065 },
  mitosis: { f: 0.0367, k: 0.0649 },
  waves:   { f: 0.018,  k: 0.051 },
};

let feed = PRESETS.coral.f;
let kill = PRESETS.coral.k;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const scale = Math.max(3, Math.floor(Math.min(canvas.width, canvas.height) / 180));
  W = Math.max(150, Math.floor(canvas.width / scale));
  H = Math.max(100, Math.floor(canvas.height / scale));
  A = new Float32Array(W * H);
  B = new Float32Array(W * H);
  nA = new Float32Array(W * H);
  nB = new Float32Array(W * H);
  offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(W, H);
  resetWorld();
}

function resetWorld() {
  A.fill(1);
  B.fill(0);
  // Seed a ring + center cluster so growth starts lush immediately
  const cx = Math.floor(W * 0.5);
  const cy = Math.floor(H * 0.5);
  seedBlob(cx, cy, 8);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const rad = Math.min(W, H) * 0.24;
    seedBlob(Math.floor(cx + Math.cos(ang) * rad), Math.floor(cy + Math.sin(ang) * rad), 4);
  }
}

function seedBlob(cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        const x = (cx + dx + W) % W;
        const y = (cy + dy + H) % H;
        B[y * W + x] = 1;
      }
    }
  }
}

function step() {
  const dA = 1.0;
  const dB = 0.5;
  for (let y = 0; y < H; y++) {
    const ym = ((y - 1 + H) % H) * W;
    const y0 = y * W;
    const yp = ((y + 1) % H) * W;
    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;
      const i = y0 + x;
      const a = A[i];
      const b = B[i];

      const lapA =
        A[y0 + xm] * 0.2 + A[y0 + xp] * 0.2 + A[ym + x] * 0.2 + A[yp + x] * 0.2 +
        A[ym + xm] * 0.05 + A[ym + xp] * 0.05 + A[yp + xm] * 0.05 + A[yp + xp] * 0.05 - a;
      const lapB =
        B[y0 + xm] * 0.2 + B[y0 + xp] * 0.2 + B[ym + x] * 0.2 + B[yp + x] * 0.2 +
        B[ym + xm] * 0.05 + B[ym + xp] * 0.05 + B[yp + xm] * 0.05 + B[yp + xp] * 0.05 - b;

      const abb = a * b * b;
      let na = a + (dA * lapA - abb + feed * (1 - a));
      let nb = b + (dB * lapB + abb - (kill + feed) * b);
      nA[i] = na < 0 ? 0 : na > 1 ? 1 : na;
      nB[i] = nb < 0 ? 0 : nb > 1 ? 1 : nb;
    }
  }
  let t = A; A = nA; nA = t;
  t = B; B = nB; nB = t;
}

function draw() {
  const data = imgData.data;
  const len = W * H;
  for (let i = 0; i < len; i++) {
    const v = Math.min(1, B[i] * 2.4);
    const o = i * 4;
    // Deep ocean → turquoise → warm ivory crest
    data[o] = 10 + Math.pow(v, 2.1) * 240;
    data[o + 1] = 16 + Math.pow(v, 0.85) * 228;
    data[o + 2] = 32 + Math.pow(v, 0.6) * 208;
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

let down = false;
function paint(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  seedBlob(gx, gy, 5);
}
canvas.addEventListener('pointerdown', (e) => { down = true; paint(e); });
window.addEventListener('pointermove', (e) => { if (down) paint(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#preset-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#preset-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const p = PRESETS[btn.dataset.preset];
    feed = p.f;
    kill = p.k;
    document.getElementById('sl-feed').value = feed;
    document.getElementById('val-feed').textContent = feed.toFixed(4);
    document.getElementById('sl-kill').value = kill;
    document.getElementById('val-kill').textContent = kill.toFixed(4);
    resetWorld();
  });
});

document.getElementById('sl-feed').addEventListener('input', (e) => {
  feed = Number(e.target.value);
  document.getElementById('val-feed').textContent = feed.toFixed(3);
});
document.getElementById('sl-kill').addEventListener('input', (e) => {
  kill = Number(e.target.value);
  document.getElementById('val-kill').textContent = kill.toFixed(3);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 10);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
