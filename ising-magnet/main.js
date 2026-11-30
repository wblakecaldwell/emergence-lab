import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 3;
let W = 0, H = 0;
let spins;
let offCanvas, offCtx, imgData;
let temp = 2.27;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = Math.max(120, Math.floor(canvas.width / SCALE));
  H = Math.max(90, Math.floor(canvas.height / SCALE));
  spins = new Int8Array(W * H);
  offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(W, H);
  resetWorld();
}

function resetWorld() {
  for (let i = 0; i < spins.length; i++) {
    spins[i] = Math.random() < 0.5 ? 1 : -1;
  }
}

function step() {
  const exp4 = Math.exp(-4 / temp);
  const exp8 = Math.exp(-8 / temp);
  const N = W * H;
  const attempts = N * 2;

  for (let k = 0; k < attempts; k++) {
    const x = (Math.random() * W) | 0;
    const y = (Math.random() * H) | 0;
    const i = y * W + x;
    const s = spins[i];

    const sum =
      spins[y * W + ((x - 1 + W) % W)] +
      spins[y * W + ((x + 1) % W)] +
      spins[((y - 1 + H) % H) * W + x] +
      spins[((y + 1) % H) * W + x];

    const dE = 2 * s * sum;
    if (dE <= 0 || (dE === 4 && Math.random() < exp4) || (dE === 8 && Math.random() < exp8)) {
      spins[i] = -s;
    }
  }
}

function draw() {
  const data = imgData.data;
  for (let i = 0; i < spins.length; i++) {
    const o = i * 4;
    if (spins[i] === 1) {
      data[o] = 244; data[o + 1] = 114; data[o + 2] = 182;
    } else {
      data[o] = 19; data[o + 1] = 24; data[o + 2] = 44;
    }
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

let down = false;
function flipAt(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  for (let dy = -12; dy <= 12; dy++) {
    for (let dx = -12; dx <= 12; dx++) {
      if (dx * dx + dy * dy <= 144) {
        spins[((gy + dy + H) % H) * W + ((gx + dx + W) % W)] = 1;
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; flipAt(e); });
window.addEventListener('pointermove', (e) => { if (down) flipAt(e); });
window.addEventListener('pointerup', () => { down = false; });

function setTemp(val) {
  temp = val;
  document.getElementById('sl-temp').value = temp;
  document.getElementById('val-temp').textContent = temp.toFixed(2);
  const label = temp < 2.15 ? 'Ordered Domains' : temp > 2.4 ? 'Disordered Noise' : 'Critical Point';
  shell.setMeta(`T = ${temp.toFixed(2)} (${label})`);
}

document.getElementById('sl-temp').addEventListener('input', (e) => setTemp(Number(e.target.value)));
document.querySelectorAll('.panel-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.panel-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    setTemp(Number(btn.dataset.t));
  });
});

const shell = initShell({ onReset: resetWorld });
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
