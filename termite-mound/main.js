import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const CELL = 5;
let GW = 0, GH = 0;
let chips;
let termites = [];
let termiteCount = 220;
let stepsPerFrame = 12;
let ticks = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  GW = Math.max(80, Math.floor(canvas.width / CELL));
  GH = Math.max(60, Math.floor(canvas.height / CELL));
  resetWorld();
}

function resetWorld() {
  chips = new Uint8Array(GW * GH);
  ticks = 0;
  for (let i = 0; i < chips.length; i++) {
    if (Math.random() < 0.24) chips[i] = 1;
  }
  spawnTermites(termiteCount);
}

function spawnTermites(n) {
  termites = [];
  for (let i = 0; i < n; i++) {
    termites.push({
      x: Math.floor(Math.random() * GW),
      y: Math.floor(Math.random() * GH),
      dir: Math.floor(Math.random() * 8),
      carrying: false,
      cooldown: 0,
    });
  }
}

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

function step() {
  ticks++;
  for (let i = 0; i < termites.length; i++) {
    const t = termites[i];
    if (t.cooldown > 0) t.cooldown--;

    t.dir = (t.dir + (Math.random() < 0.34 ? -1 : Math.random() < 0.5 ? 1 : 0) + 8) % 8;
    const nx = (t.x + DX[t.dir] + GW) % GW;
    const ny = (t.y + DY[t.dir] + GH) % GH;
    const nIdx = ny * GW + nx;
    const cIdx = t.y * GW + t.x;

    if (!t.carrying && t.cooldown === 0 && chips[nIdx]) {
      // Pick up chip
      chips[nIdx] = 0;
      t.carrying = true;
      t.dir = (t.dir + 4) % 8;
    } else if (t.carrying && chips[nIdx] && !chips[cIdx]) {
      // Drop chip adjacent to an existing chip
      chips[cIdx] = 1;
      t.carrying = false;
      t.dir = (t.dir + 4 + (Math.random() < 0.5 ? 1 : -1)) % 8;
      t.cooldown = 4;
    }

    t.x = nx;
    t.y = ny;
  }
}

function draw() {
  ctx.fillStyle = '#13100d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw woodchips with subtle neighbor-based warmth so dense piles glow richer
  for (let y = 0; y < GH; y++) {
    const row = y * GW;
    for (let x = 0; x < GW; x++) {
      if (!chips[row + x]) continue;
      let n = 0;
      if (x > 0 && chips[row + x - 1]) n++;
      if (x < GW - 1 && chips[row + x + 1]) n++;
      if (y > 0 && chips[row - GW + x]) n++;
      if (y < GH - 1 && chips[row + GW + x]) n++;

      ctx.fillStyle = n >= 3 ? '#f4c26b' : n >= 1 ? '#c88c42' : '#7d562d';
      ctx.fillRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
    }
  }

  // Draw termites
  for (let i = 0; i < termites.length; i++) {
    const t = termites[i];
    ctx.fillStyle = t.carrying ? '#fff3d1' : '#ff6b4a';
    ctx.beginPath();
    ctx.arc(t.x * CELL + CELL * 0.5, t.y * CELL + CELL * 0.5, t.carrying ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

let down = false;
function scatterAt(e) {
  const gx = Math.floor(e.clientX / CELL);
  const gy = Math.floor(e.clientY / CELL);
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      if (dx * dx + dy * dy <= 36 && Math.random() < 0.45) {
        const x = (gx + dx + GW) % GW;
        const y = (gy + dy + GH) % GH;
        chips[y * GW + x] = 1;
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; scatterAt(e); });
window.addEventListener('pointermove', (e) => { if (down) scatterAt(e); });
window.addEventListener('pointerup', () => { down = false; });

document.getElementById('sl-speed').addEventListener('input', (e) => {
  stepsPerFrame = Number(e.target.value);
  document.getElementById('val-speed').textContent = `${stepsPerFrame}x`;
});
document.getElementById('sl-termites').addEventListener('input', (e) => {
  termiteCount = Number(e.target.value);
  document.getElementById('val-termites').textContent = termiteCount;
  spawnTermites(termiteCount);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, stepsPerFrame);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) step();
    if (++frame % 20 === 0) {
      shell.setMeta(`${termites.length} termites · ${ticks.toLocaleString()} steps`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
