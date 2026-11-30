import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const AGENT_COUNT = 18000;
let W = 0, H = 0;
let trail, nextTrail;
let offCanvas, offCtx, imgData;

const ax = new Float32Array(AGENT_COUNT);
const ay = new Float32Array(AGENT_COUNT);
const aa = new Float32Array(AGENT_COUNT);

let sensorAngle = (28 * Math.PI) / 180;
let turnSpeed = (32 * Math.PI) / 180;
let sensorDist = 11;
let decay = 0.94;
let moveSpeed = 1.45;
let palette = 'network';

const PRESETS = {
  network: { angle: 28, turn: 32, dist: 11, decay: 0.94, speed: 1.45 },
  coral:   { angle: 44, turn: 46, dist: 16, decay: 0.92, speed: 1.25 },
  cells:   { angle: 62, turn: 38, dist: 8,  decay: 0.955, speed: 1.6 },
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const scale = Math.max(1.5, Math.min(2.5, Math.sqrt((canvas.width * canvas.height) / (440 * 280))));
  W = Math.max(200, Math.floor(canvas.width / scale));
  H = Math.max(140, Math.floor(canvas.height / scale));
  trail = new Float32Array(W * H);
  nextTrail = new Float32Array(W * H);
  offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(W, H);
  seedAgents();
}

function seedAgents() {
  trail.fill(0);
  const cx = W * 0.5;
  const cy = H * 0.5;
  const rad = Math.min(W, H) * 0.36;
  for (let i = 0; i < AGENT_COUNT; i++) {
    const r = Math.sqrt(Math.random()) * rad;
    const theta = Math.random() * Math.PI * 2;
    ax[i] = cx + Math.cos(theta) * r;
    ay[i] = cy + Math.sin(theta) * r;
    aa[i] = theta + Math.PI + (Math.random() - 0.5) * 0.5;
  }
}

function sample(x, y) {
  const ix = ((x | 0) + W) % W;
  const iy = ((y | 0) + H) % H;
  return trail[iy * W + ix];
}

function step() {
  for (let i = 0; i < AGENT_COUNT; i++) {
    const x = ax[i];
    const y = ay[i];
    let angle = aa[i];

    const f = sample(x + Math.cos(angle) * sensorDist, y + Math.sin(angle) * sensorDist);
    const l = sample(x + Math.cos(angle - sensorAngle) * sensorDist, y + Math.sin(angle - sensorAngle) * sensorDist);
    const r = sample(x + Math.cos(angle + sensorAngle) * sensorDist, y + Math.sin(angle + sensorAngle) * sensorDist);

    if (f > l && f > r) {
      // keep straight
    } else if (f < l && f < r) {
      angle += (Math.random() < 0.5 ? -1 : 1) * turnSpeed;
    } else if (l > r) {
      angle -= turnSpeed;
    } else if (r > l) {
      angle += turnSpeed;
    }

    let nx = x + Math.cos(angle) * moveSpeed;
    let ny = y + Math.sin(angle) * moveSpeed;
    if (nx < 0) nx += W;
    else if (nx >= W) nx -= W;
    if (ny < 0) ny += H;
    else if (ny >= H) ny -= H;

    ax[i] = nx;
    ay[i] = ny;
    aa[i] = angle;

    const idx = (ny | 0) * W + (nx | 0);
    trail[idx] = Math.min(1, trail[idx] + 0.34);
  }

  // 3x3 box blur diffusion + decay
  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    for (let x = 1; x < W - 1; x++) {
      const i = row + x;
      const sum =
        trail[i - W - 1] + trail[i - W] + trail[i - W + 1] +
        trail[i - 1]     + trail[i]     + trail[i + 1] +
        trail[i + W - 1] + trail[i + W] + trail[i + W + 1];
      nextTrail[i] = (sum / 9) * decay;
    }
  }
  const tmp = trail;
  trail = nextTrail;
  nextTrail = tmp;
}

function draw() {
  const data = imgData.data;
  const len = W * H;
  for (let i = 0; i < len; i++) {
    const v = Math.min(1, trail[i] * 1.45);
    const o = i * 4;
    if (palette === 'coral') {
      data[o] = 8 + Math.pow(v, 0.9) * 245;
      data[o + 1] = 10 + Math.pow(v, 1.5) * 145;
      data[o + 2] = 18 + Math.pow(v, 0.7) * 190;
    } else if (palette === 'cells') {
      data[o] = 8 + Math.pow(v, 1.2) * 240;
      data[o + 1] = 12 + Math.pow(v, 0.85) * 220;
      data[o + 2] = 16 + Math.pow(v, 2.0) * 120;
    } else {
      data[o] = 7 + Math.pow(v, 1.7) * 185;
      data[o + 1] = 12 + Math.pow(v, 0.85) * 240;
      data[o + 2] = 18 + Math.pow(v, 0.72) * 210;
    }
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

// Drop nutrient hub on click/drag
let down = false;
function dropFood(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  const r = 10;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        const x = (gx + dx + W) % W;
        const y = (gy + dy + H) % H;
        trail[y * W + x] = 1.0;
      }
    }
  }
}

canvas.addEventListener('pointerdown', (e) => { down = true; dropFood(e); });
window.addEventListener('pointermove', (e) => { if (down) dropFood(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#preset-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#preset-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    palette = btn.dataset.preset;
    const p = PRESETS[palette];
    sensorAngle = (p.angle * Math.PI) / 180;
    turnSpeed = (p.turn * Math.PI) / 180;
    sensorDist = p.dist;
    decay = p.decay;
    moveSpeed = p.speed;
    document.getElementById('sl-angle').value = p.angle;
    document.getElementById('val-angle').textContent = `${p.angle}°`;
    document.getElementById('sl-dist').value = p.dist;
    document.getElementById('val-dist').textContent = p.dist;
    document.getElementById('sl-decay').value = p.decay;
    document.getElementById('val-decay').textContent = p.decay.toFixed(3);
  });
});

document.getElementById('sl-angle').addEventListener('input', (e) => {
  const deg = Number(e.target.value);
  sensorAngle = (deg * Math.PI) / 180;
  document.getElementById('val-angle').textContent = `${deg}°`;
});
document.getElementById('sl-dist').addEventListener('input', (e) => {
  sensorDist = Number(e.target.value);
  document.getElementById('val-dist').textContent = sensorDist;
});
document.getElementById('sl-decay').addEventListener('input', (e) => {
  decay = Number(e.target.value);
  document.getElementById('val-decay').textContent = decay.toFixed(3);
});

const shell = initShell({ onReset: seedAgents });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
