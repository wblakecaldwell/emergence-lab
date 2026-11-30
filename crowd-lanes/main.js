import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let topWall = 0, botWall = 0;
let walkers = [];
let obstacles = [];
let count = 220;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  const corrH = Math.min(360, H * 0.56);
  topWall = (H - corrH) * 0.5;
  botWall = (H + corrH) * 0.5;
  if (walkers.length === 0) resetWorld();
}

function resetWorld() {
  walkers = [];
  obstacles = [];
  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    walkers.push({
      x: Math.random() * W,
      y: topWall + 16 + Math.random() * (botWall - topWall - 32),
      vx: dir * (1.2 + Math.random() * 0.5),
      vy: 0,
      dir,
      speed: 1.45 + Math.random() * 0.45,
      r: 5.5,
    });
  }
}

function step() {
  for (let i = 0; i < walkers.length; i++) {
    const a = walkers[i];
    // Desired forward velocity
    let fx = (a.dir * a.speed - a.vx) * 0.14;
    let fy = -a.vy * 0.12;

    // Pairwise social force
    for (let j = 0; j < walkers.length; j++) {
      if (i === j) continue;
      const b = walkers[j];
      let dx = a.x - b.x;
      if (dx > W * 0.5) dx -= W; else if (dx < -W * 0.5) dx += W;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      const range = a.dir !== b.dir ? 46 : 24;

      if (d2 < range * range && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;

        // Hard personal space repulsion
        const minD = a.r + b.r + 3;
        if (d < minD) {
          const push = (minD - d) * 0.35;
          fx += nx * push;
          fy += ny * push;
        }

        // Predictive sidestep against oncoming walkers ahead
        if (a.dir !== b.dir && (b.x - a.x) * a.dir > 0) {
          const strength = (1 - d / range) * 0.48;
          // Mild natural preference to sidestep right/clear side creates rapid lane-locking
          const side = Math.abs(dy) < 2 ? a.dir : Math.sign(dy);
          fy += side * strength;
          fx -= a.dir * strength * 0.18;
        }
      }
    }

    // Obstacles
    for (const ob of obstacles) {
      const dx = a.x - ob.x;
      const dy = a.y - ob.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = ob.r + a.r + 12;
      if (d < minD) {
        const push = ((minD - d) / minD) * 1.4;
        fx += (dx / d) * push;
        fy += (dy / d) * push;
      }
    }

    // Corridor walls
    if (a.y < topWall + 14) fy += (topWall + 14 - a.y) * 0.18;
    if (a.y > botWall - 14) fy -= (a.y - (botWall - 14)) * 0.18;

    a.vx += fx;
    a.vy += fy;
    const sp = Math.hypot(a.vx, a.vy);
    const maxSp = a.speed * 1.35;
    if (sp > maxSp) { a.vx = (a.vx / sp) * maxSp; a.vy = (a.vy / sp) * maxSp; }

    a.x = (a.x + a.vx + W) % W;
    a.y = Math.max(topWall + a.r, Math.min(botWall - a.r, a.y + a.vy));
  }
}

function draw() {
  ctx.fillStyle = 'rgba(11, 13, 20, 0.38)';
  ctx.fillRect(0, 0, W, H);

  // Corridor floor & walls
  ctx.fillStyle = 'rgba(22, 26, 39, 0.35)';
  ctx.fillRect(0, topWall, W, botWall - topWall);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, topWall); ctx.lineTo(W, topWall);
  ctx.moveTo(0, botWall); ctx.lineTo(W, botWall);
  ctx.stroke();

  // Obstacles
  for (const ob of obstacles) {
    ctx.fillStyle = '#252c40';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Walkers
  for (let i = 0; i < walkers.length; i++) {
    const w = walkers[i];
    ctx.fillStyle = w.dir === 1 ? '#5ce1e6' : '#fb923c';
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.clientY > topWall + 20 && e.clientY < botWall - 20) {
    if (obstacles.length >= 6) obstacles.shift();
    obstacles.push({ x: e.clientX, y: e.clientY, r: 22 });
  }
});

document.getElementById('sl-count').addEventListener('input', (e) => {
  count = Number(e.target.value);
  document.getElementById('val-count').textContent = count;
  resetWorld();
  shell.setMeta(`${count} walkers · spontaneous two-way lanes`);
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
