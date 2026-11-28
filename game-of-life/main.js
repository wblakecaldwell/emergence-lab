import { initShell } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const CELL = 6;
let GW = 0, GH = 0;
let grid, nextGrid, trail;
let gen = 0;
let seedMode = 'guns';
let targetFps = 20;

const GOSPER_GUN = [
  [0,4],[0,5],[1,4],[1,5],
  [10,4],[10,5],[10,6],[11,3],[11,7],[12,2],[12,8],[13,2],[13,8],
  [14,5],[15,3],[15,7],[16,4],[16,5],[16,6],[17,5],
  [20,2],[20,3],[20,4],[21,2],[21,3],[21,4],[22,1],[22,5],
  [24,0],[24,1],[24,5],[24,6],
  [34,2],[34,3],[35,2],[35,3],
];

const RPENT = [[1,0],[2,0],[0,1],[1,1],[1,2]];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  GW = Math.max(80, Math.floor(canvas.width / CELL));
  GH = Math.max(60, Math.floor(canvas.height / CELL));
  grid = new Uint8Array(GW * GH);
  nextGrid = new Uint8Array(GW * GH);
  trail = new Float32Array(GW * GH);
  resetWorld();
}

function stamp(pattern, ox, oy, flipX = false, flipY = false) {
  for (const [dx, dy] of pattern) {
    const x = (ox + (flipX ? -dx : dx) + GW) % GW;
    const y = (oy + (flipY ? -dy : dy) + GH) % GH;
    grid[y * GW + x] = 1;
    trail[y * GW + x] = 1;
  }
}

function resetWorld() {
  grid.fill(0);
  trail.fill(0);
  gen = 0;

  if (seedMode === 'guns') {
    stamp(GOSPER_GUN, Math.floor(GW * 0.14), Math.floor(GH * 0.18), false, false);
    stamp(GOSPER_GUN, Math.floor(GW * 0.86), Math.floor(GH * 0.82), true, true);
  } else if (seedMode === 'rpent') {
    stamp(RPENT, Math.floor(GW * 0.5), Math.floor(GH * 0.5));
  } else {
    for (let i = 0; i < grid.length; i++) {
      if (Math.random() < 0.24) {
        grid[i] = 1;
        trail[i] = 1;
      }
    }
  }
}

function step() {
  for (let y = 0; y < GH; y++) {
    const ym = ((y - 1 + GH) % GH) * GW;
    const y0 = y * GW;
    const yp = ((y + 1) % GH) * GW;
    for (let x = 0; x < GW; x++) {
      const xm = (x - 1 + GW) % GW;
      const xp = (x + 1) % GW;
      const n =
        grid[ym + xm] + grid[ym + x] + grid[ym + xp] +
        grid[y0 + xm] +                grid[y0 + xp] +
        grid[yp + xm] + grid[yp + x] + grid[yp + xp];
      const i = y0 + x;
      const alive = grid[i];
      const next = (alive && (n === 2 || n === 3)) || (!alive && n === 3) ? 1 : 0;
      nextGrid[i] = next;
      trail[i] = next ? 1 : trail[i] * 0.88;
    }
  }
  const t = grid; grid = nextGrid; nextGrid = t;
  gen++;
}

function draw() {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < GH; y++) {
    const row = y * GW;
    for (let x = 0; x < GW; x++) {
      const i = row + x;
      if (grid[i]) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
      } else if (trail[i] > 0.06) {
        const a = trail[i] * 0.45;
        ctx.fillStyle = `rgba(56, 189, 248, ${a.toFixed(2)})`;
        ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      }
    }
  }
}

let down = false;
function paint(e) {
  const gx = Math.floor(e.clientX / CELL);
  const gy = Math.floor(e.clientY / CELL);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (Math.random() < 0.7) {
        const x = (gx + dx + GW) % GW;
        const y = (gy + dy + GH) % GH;
        grid[y * GW + x] = 1;
        trail[y * GW + x] = 1;
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; paint(e); });
window.addEventListener('pointermove', (e) => { if (down) paint(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#seed-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#seed-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    seedMode = btn.dataset.seed;
    resetWorld();
  });
});

document.getElementById('sl-fps').addEventListener('input', (e) => {
  targetFps = Number(e.target.value);
  document.getElementById('val-fps').textContent = `${targetFps} gen/s`;
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let lastTick = 0;
function loop(now) {
  if (!shell.isPaused() && now - lastTick >= 1000 / targetFps) {
    lastTick = now;
    step();
    if (gen % 5 === 0) shell.setMeta(`Generation ${gen.toLocaleString()} · B3/S23`);
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
