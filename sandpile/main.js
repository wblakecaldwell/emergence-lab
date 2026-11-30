import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SIZE = 181; // Odd square for crisp symmetry
let grid = new Int32Array(SIZE * SIZE);
let next = new Int32Array(SIZE * SIZE);

const offCanvas = document.createElement('canvas');
offCanvas.width = SIZE;
offCanvas.height = SIZE;
const offCtx = offCanvas.getContext('2d');
const imgData = offCtx.createImageData(SIZE, SIZE);

const PALETTES = {
  amber: [[12, 13, 22], [46, 86, 132], [234, 152, 46], [255, 228, 128]],
  ocean: [[9, 14, 24],  [26, 118, 152], [68, 214, 200], [235, 252, 250]],
  neon:  [[12, 9, 22],  [98, 46, 168], [232, 74, 154], [255, 212, 102]],
};

let palName = 'amber';
let topples = 0;

function resetWorld() {
  grid.fill(0);
  topples = 0;
  const c = (SIZE >> 1) * SIZE + (SIZE >> 1);
  grid[c] = 65000;
}

function stepBatch() {
  let active = false;
  for (let pass = 0; pass < 36; pass++) {
    next.set(grid);
    let any = false;
    for (let y = 1; y < SIZE - 1; y++) {
      const row = y * SIZE;
      for (let x = 1; x < SIZE - 1; x++) {
        const i = row + x;
        const v = grid[i];
        if (v >= 4) {
          const drop = v >> 2;
          next[i] -= drop << 2;
          next[i - 1] += drop;
          next[i + 1] += drop;
          next[i - SIZE] += drop;
          next[i + SIZE] += drop;
          topples += drop;
          any = true;
        }
      }
    }
    const t = grid; grid = next; next = t;
    if (!any) break;
    active = true;
  }
  return active;
}

function draw() {
  const pal = PALETTES[palName];
  const data = imgData.data;
  for (let i = 0; i < SIZE * SIZE; i++) {
    const v = grid[i];
    const c = v >= 4 ? [255, 255, 255] : pal[v];
    const o = i * 4;
    data[o] = c[0];
    data[o + 1] = c[1];
    data[o + 2] = c[2];
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);

  ctx.fillStyle = `rgb(${pal[0][0]},${pal[0][1]},${pal[0][2]})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const side = Math.min(canvas.width, canvas.height) * 0.92;
  const ox = (canvas.width - side) * 0.5;
  const oy = (canvas.height - side) * 0.5;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, ox, oy, side, side);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

canvas.addEventListener('pointerdown', (e) => {
  const side = Math.min(canvas.width, canvas.height) * 0.92;
  const ox = (canvas.width - side) * 0.5;
  const oy = (canvas.height - side) * 0.5;
  const gx = Math.floor(((e.clientX - ox) / side) * SIZE);
  const gy = Math.floor(((e.clientY - oy) / side) * SIZE);
  if (gx > 1 && gx < SIZE - 1 && gy > 1 && gy < SIZE - 1) {
    grid[gy * SIZE + gx] += 4000;
  }
});

document.querySelectorAll('#pal-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pal-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    palName = btn.dataset.pal;
  });
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();
resetWorld();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) stepBatch();
    if (++frame % 15 === 0) {
      shell.setMeta(`${topples.toLocaleString()} grain topples`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
