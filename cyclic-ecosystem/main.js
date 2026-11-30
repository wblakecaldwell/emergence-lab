import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 3;
let W = 0, H = 0;
let grid, nextGrid;
let offCanvas, offCtx, imgData;
let threshold = 3;

const PALETTE = [
  [255, 88, 148],  // Species 0: Magenta
  [64, 218, 232],  // Species 1: Cyan
  [252, 206, 86],  // Species 2: Gold
];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = Math.max(140, Math.floor(canvas.width / SCALE));
  H = Math.max(100, Math.floor(canvas.height / SCALE));
  grid = new Uint8Array(W * H);
  nextGrid = new Uint8Array(W * H);
  offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(W, H);
  resetWorld();
}

function resetWorld() {
  for (let i = 0; i < grid.length; i++) {
    grid[i] = (Math.random() * 3) | 0;
  }
}

function step() {
  for (let y = 0; y < H; y++) {
    const ym = ((y - 1 + H) % H) * W;
    const y0 = y * W;
    const yp = ((y + 1) % H) * W;
    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;
      const i = y0 + x;
      const me = grid[i];
      const predator = (me + 1) % 3;

      let count = 0;
      if (grid[ym + xm] === predator) count++;
      if (grid[ym + x]  === predator) count++;
      if (grid[ym + xp] === predator) count++;
      if (grid[y0 + xm] === predator) count++;
      if (grid[y0 + xp] === predator) count++;
      if (grid[yp + xm] === predator) count++;
      if (grid[yp + x]  === predator) count++;
      if (grid[yp + xp] === predator) count++;

      nextGrid[i] = count >= threshold ? predator : me;
    }
  }
  const tmp = grid;
  grid = nextGrid;
  nextGrid = tmp;
}

function draw() {
  const data = imgData.data;
  for (let i = 0; i < grid.length; i++) {
    const c = PALETTE[grid[i]];
    const o = i * 4;
    data[o] = c[0];
    data[o + 1] = c[1];
    data[o + 2] = c[2];
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

let down = false;
function stir(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  for (let dy = -9; dy <= 9; dy++) {
    for (let dx = -9; dx <= 9; dx++) {
      if (dx * dx + dy * dy <= 81) {
        const x = (gx + dx + W) % W;
        const y = (gy + dy + H) % H;
        grid[y * W + x] = (Math.random() * 3) | 0;
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; stir(e); });
window.addEventListener('pointermove', (e) => { if (down) stir(e); });
window.addEventListener('pointerup', () => { down = false; });

document.getElementById('sl-thresh').addEventListener('input', (e) => {
  threshold = Number(e.target.value);
  document.getElementById('val-thresh').textContent = threshold;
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
