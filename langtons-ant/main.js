import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const CELL = 4;
let GW = 0, GH = 0;
let grid;
let ants = [];
let rule = 'RL';
let stepsPerFrame = 80;
let totalSteps = 0;

const COLORS = [
  '#0c0e17',
  '#a78bfa',
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#f472b6',
  '#818cf8',
  '#2dd4bf',
  '#facc15',
  '#fb923c',
  '#e879f9',
];

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  GW = Math.max(100, Math.floor(canvas.width / CELL));
  GH = Math.max(80, Math.floor(canvas.height / CELL));
  resetWorld();
}

function resetWorld() {
  grid = new Uint8Array(GW * GH);
  totalSteps = 0;
  ants = [{ x: Math.floor(GW * 0.5), y: Math.floor(GH * 0.5), dir: 0 }];
  ctx.fillStyle = COLORS[0];
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function stepAnts() {
  const states = rule.length;
  for (let i = 0; i < ants.length; i++) {
    const a = ants[i];
    const idx = a.y * GW + a.x;
    const state = grid[idx];
    const turn = rule[state] === 'R' ? 1 : 3;
    a.dir = (a.dir + turn) % 4;
    const nextState = (state + 1) % states;
    grid[idx] = nextState;

    ctx.fillStyle = COLORS[nextState % COLORS.length];
    ctx.fillRect(a.x * CELL, a.y * CELL, CELL, CELL);

    a.x = (a.x + DX[a.dir] + GW) % GW;
    a.y = (a.y + DY[a.dir] + GH) % GH;
  }
  totalSteps++;
}

canvas.addEventListener('pointerdown', (e) => {
  const gx = Math.floor(e.clientX / CELL);
  const gy = Math.floor(e.clientY / CELL);
  if (gx >= 0 && gx < GW && gy >= 0 && gy < GH) {
    ants.push({ x: gx, y: gy, dir: (Math.random() * 4) | 0 });
  }
});

document.querySelectorAll('#rule-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rule-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rule = btn.dataset.rule;
    resetWorld();
  });
});

document.getElementById('sl-speed').addEventListener('input', (e) => {
  stepsPerFrame = Number(e.target.value);
  document.getElementById('val-speed').textContent = stepsPerFrame;
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, stepsPerFrame);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) stepAnts();
    // Draw glowing ant heads
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < ants.length; i++) {
      ctx.fillRect(ants[i].x * CELL, ants[i].y * CELL, CELL, CELL);
    }
    if (++frame % 10 === 0) {
      shell.setMeta(`Step ${totalSteps.toLocaleString()} · Rule ${rule} · ${ants.length} ant${ants.length > 1 ? 's' : ''}`);
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
