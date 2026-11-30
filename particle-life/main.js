import { initShell, createFrameClock } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const COLORS = ['#ff5c8a', '#ffd166', '#63f5d0', '#64a6ff', '#c084fc'];
const N = 900;
const TYPES = COLORS.length;

let W = 0, H = 0;
const px = new Float32Array(N);
const py = new Float32Array(N);
const vx = new Float32Array(N);
const vy = new Float32Array(N);
const pt = new Uint8Array(N);

let rMax = 85;
let simSpeed = 1.0;
let matrix = [];
let activePreset = 'snakes';

const PRESETS = {
  snakes: [
    [ 0.42,  0.26, -0.18, -0.10,  0.06],
    [-0.18,  0.40,  0.28, -0.12, -0.06],
    [-0.06, -0.18,  0.42,  0.28, -0.12],
    [-0.12, -0.06, -0.18,  0.40,  0.28],
    [ 0.28, -0.12, -0.06, -0.18,  0.42],
  ],
  cells: [
    [ 0.48,  0.22, -0.36, -0.12,  0.12],
    [ 0.22,  0.26, -0.24,  0.30, -0.18],
    [-0.24, -0.18,  0.42,  0.18, -0.30],
    [-0.12,  0.24,  0.18,  0.38,  0.22],
    [ 0.12, -0.24, -0.24,  0.22,  0.46],
  ],
  orbits: [
    [ 0.16,  0.42, -0.28,  0.08, -0.16],
    [-0.42,  0.16,  0.42, -0.28,  0.08],
    [ 0.28, -0.42,  0.16,  0.42, -0.28],
    [-0.08,  0.28, -0.42,  0.16,  0.42],
    [ 0.16, -0.08,  0.28, -0.42,  0.16],
  ],
};

function setPreset(name) {
  activePreset = name;
  if (name === 'random') {
    matrix = Array.from({ length: TYPES }, () =>
      Array.from({ length: TYPES }, () => +(Math.random() * 2 - 1).toFixed(2))
    );
  } else {
    matrix = PRESETS[name].map((r) => [...r]);
  }
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  if (matrix.length === 0) {
    setPreset('snakes');
    resetParticles();
  }
}

function resetParticles() {
  for (let i = 0; i < N; i++) {
    px[i] = Math.random() * W;
    py[i] = Math.random() * H;
    vx[i] = 0;
    vy[i] = 0;
    pt[i] = i % TYPES;
  }
}

function step(dt = 1.0) {
  const beta = 0.3;
  const friction = Math.pow(0.72, dt);
  const forceScale = 0.28 * dt;
  const maxSpeed = 2.8;
  const maxSpeed2 = maxSpeed * maxSpeed;
  const rMax2 = rMax * rMax;
  const halfW = W * 0.5;
  const halfH = H * 0.5;

  for (let i = 0; i < N; i++) {
    let fx = 0, fy = 0;
    const xi = px[i], yi = py[i];
    const row = matrix[pt[i]];

    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      let dx = px[j] - xi;
      let dy = py[j] - yi;
      if (dx > halfW) dx -= W; else if (dx < -halfW) dx += W;
      if (dy > halfH) dy -= H; else if (dy < -halfH) dy += H;

      const d2 = dx * dx + dy * dy;
      if (d2 > 0.001 && d2 < rMax2) {
        const d = Math.sqrt(d2);
        const r = d / rMax;
        let f = 0;
        if (r < beta) {
          f = r / beta - 1;
        } else {
          const g = row[pt[j]];
          f = g * (1 - Math.abs(2 * r - 1 - beta) / (1 - beta));
        }
        fx += (dx / d) * f;
        fy += (dy / d) * f;
      }
    }

    let nvx = (vx[i] + fx * forceScale) * friction;
    let nvy = (vy[i] + fy * forceScale) * friction;
    const sp2 = nvx * nvx + nvy * nvy;
    if (sp2 > maxSpeed2) {
      const s = maxSpeed / Math.sqrt(sp2);
      nvx *= s;
      nvy *= s;
    }
    vx[i] = nvx;
    vy[i] = nvy;
  }

  for (let i = 0; i < N; i++) {
    px[i] = (px[i] + vx[i] * dt + W) % W;
    py[i] = (py[i] + vy[i] * dt + H) % H;
  }
}

function draw() {
  ctx.fillStyle = 'rgba(9, 11, 18, 0.36)';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < N; i++) {
    ctx.fillStyle = COLORS[pt[i]];
    ctx.beginPath();
    ctx.arc(px[i], py[i], 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Stir with mouse
let down = false;
let lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => { down = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('pointermove', (e) => {
  if (!down) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  for (let i = 0; i < N; i++) {
    const dist2 = (px[i] - e.clientX) ** 2 + (py[i] - e.clientY) ** 2;
    if (dist2 < 120 * 120) {
      vx[i] += dx * 0.25;
      vy[i] += dy * 0.25;
    }
  }
});
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#preset-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#preset-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    setPreset(btn.dataset.preset);
  });
});

document.getElementById('sl-radius').addEventListener('input', (e) => {
  rMax = Number(e.target.value);
  document.getElementById('val-radius').textContent = `${rMax} px`;
});

document.getElementById('sl-speed').addEventListener('input', (e) => {
  simSpeed = Number(e.target.value);
  document.getElementById('val-speed').textContent = `${simSpeed.toFixed(2).replace(/0$/, '')}×`;
});

const shell = initShell({ onReset: resetParticles });
window.addEventListener('resize', resize);
resize();

const tickFrame = createFrameClock();
function loop(now) {
  const dtScale = tickFrame(now);
  if (!shell.isPaused()) {
    const effSpeed = simSpeed * dtScale;
    const substeps = Math.max(1, Math.ceil(effSpeed));
    const dt = effSpeed / substeps;
    for (let s = 0; s < substeps; s++) step(dt);
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
