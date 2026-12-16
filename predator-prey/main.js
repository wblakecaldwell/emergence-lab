import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 4;
let W = 0, H = 0;
// 0 = dirt, 1 = grass, 2 = rabbit, 3 = fox
let grid, nextGrid;
let offCanvas, offCtx, imgData;
let grassGrow = 0.08;
let dropMode = 'fox';

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = Math.max(100, Math.floor(canvas.width / SCALE));
  H = Math.max(70, Math.floor(canvas.height / SCALE));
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
    const r = Math.random();
    if (r < 0.05) grid[i] = 3;
    else if (r < 0.24) grid[i] = 2;
    else if (r < 0.72) grid[i] = 1;
    else grid[i] = 0;
  }
}

const NB_X = [-1, 0, 1, -1, 1, -1, 0, 1];
const NB_Y = [-1, -1, -1, 0, 0, 1, 1, 1];

function step() {
  nextGrid.set(grid);
  const len = W * H;

  // Stochastic spatial Lotka-Volterra update
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const state = grid[i];
      const d = (Math.random() * 8) | 0;
      const nx = (x + NB_X[d] + W) % W;
      const ny = (y + NB_Y[d] + H) % H;
      const ni = ny * W + nx;
      const nb = grid[ni];

      if (state === 0) {
        // Dirt becomes grass if neighbor is grass (or tiny spontaneous seed)
        if ((nb === 1 && Math.random() < grassGrow * 3.8) || Math.random() < 0.0015) {
          nextGrid[i] = 1;
        }
      } else if (state === 1) {
        // Grass eaten by neighboring rabbit
        if (nb === 2 && Math.random() < 0.34) {
          nextGrid[i] = 2;
        }
      } else if (state === 2) {
        // Rabbit hunted by neighboring fox, or starves slowly
        if (nb === 3 && Math.random() < 0.42) {
          nextGrid[i] = 3;
        } else if (nb === 0 && Math.random() < 0.14) {
          nextGrid[i] = 0;
        } else if (Math.random() < 0.03) {
          nextGrid[i] = 0;
        }
      } else if (state === 3) {
        // Fox dies of old age / starvation. Foxes only reproduce when a neighboring
        // rabbit samples them (~0.42/8 per rabbit neighbor per step), so this rate
        // must stay low or foxes go extinct within a few hundred steps (0.13 did).
        if (Math.random() < 0.025) {
          nextGrid[i] = 0;
        }
      }
    }
  }

  const tmp = grid;
  grid = nextGrid;
  nextGrid = tmp;
  return len;
}

function draw() {
  const data = imgData.data;
  let rabbits = 0, foxes = 0;
  for (let i = 0; i < grid.length; i++) {
    const o = i * 4;
    const s = grid[i];
    if (s === 0) {
      data[o] = 14; data[o + 1] = 17; data[o + 2] = 20;
    } else if (s === 1) {
      data[o] = 36; data[o + 1] = 132; data[o + 2] = 72;
    } else if (s === 2) {
      rabbits++;
      data[o] = 232; data[o + 1] = 244; data[o + 2] = 236;
    } else {
      foxes++;
      data[o] = 250; data[o + 1] = 112; data[o + 2] = 52;
    }
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
  return { rabbits, foxes };
}

let down = false;
function paint(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  const val = dropMode === 'fox' ? 3 : dropMode === 'rabbit' ? 2 : 1;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      if (dx * dx + dy * dy <= 36 && Math.random() < 0.65) {
        grid[((gy + dy + H) % H) * W + ((gx + dx + W) % W)] = val;
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; paint(e); });
window.addEventListener('pointermove', (e) => { if (down) paint(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#drop-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#drop-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    dropMode = btn.dataset.drop;
  });
});

document.getElementById('sl-grow').addEventListener('input', (e) => {
  grassGrow = Number(e.target.value);
  document.getElementById('val-grow').textContent = grassGrow.toFixed(2);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  const stats = draw();
  if (++frame % 15 === 0) {
    shell.setMeta(`${stats.rabbits.toLocaleString()} rabbits · ${stats.foxes.toLocaleString()} foxes`);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
