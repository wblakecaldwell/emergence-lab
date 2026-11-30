import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let flies = [];
let count = 320;
let visionRadius = 140;
let coupling = 0.09;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  if (flies.length === 0) resetWorld();
}

function resetWorld() {
  flies = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    flies.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: Math.cos(a) * (0.25 + Math.random() * 0.45),
      vy: Math.sin(a) * (0.25 + Math.random() * 0.45),
      phase: Math.random(),
      freq: 0.0082 + (Math.random() - 0.5) * 0.0008,
      glow: 0,
    });
  }
}

function step() {
  const r2 = visionRadius * visionRadius;
  const flashed = [];

  for (let i = 0; i < flies.length; i++) {
    const f = flies[i];
    f.x += f.vx;
    f.y += f.vy;
    f.vx += (Math.random() - 0.5) * 0.03;
    f.vy += (Math.random() - 0.5) * 0.03;
    const sp = Math.hypot(f.vx, f.vy);
    if (sp > 0.75) { f.vx = (f.vx / sp) * 0.75; f.vy = (f.vy / sp) * 0.75; }
    if (f.x < 0) f.x += W; else if (f.x >= W) f.x -= W;
    if (f.y < 0) f.y += H; else if (f.y >= H) f.y -= H;

    f.phase += f.freq;
    f.glow *= 0.89;
    if (f.phase >= 1) {
      f.phase -= 1;
      f.glow = 1.0;
      flashed.push(i);
    }
  }

  // Pulse-coupled nudge for neighbors of flashing fireflies
  for (let k = 0; k < flashed.length; k++) {
    const src = flies[flashed[k]];
    for (let j = 0; j < flies.length; j++) {
      if (j === flashed[k]) continue;
      const dst = flies[j];
      const dx = dst.x - src.x;
      const dy = dst.y - src.y;
      if (dx * dx + dy * dy <= r2) {
        if (dst.phase > 0.08 && dst.phase < 0.96) {
          dst.phase = Math.min(0.999, dst.phase + coupling * dst.phase * (1 - dst.phase) * 3.2);
        }
      }
    }
  }
}

function computeOrderParameter() {
  let sx = 0, sy = 0;
  for (let i = 0; i < flies.length; i++) {
    const a = flies[i].phase * Math.PI * 2;
    sx += Math.cos(a);
    sy += Math.sin(a);
  }
  return Math.hypot(sx, sy) / Math.max(1, flies.length);
}

function draw() {
  // Deep summer night sky
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(1, '#0d151d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < flies.length; i++) {
    const f = flies[i];
    const g = f.glow;
    if (g > 0.04) {
      const rad = 8 + g * 28;
      const grad = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, rad);
      grad.addColorStop(0, `rgba(255, 255, 210, ${g})`);
      grad.addColorStop(0.28, `rgba(220, 255, 90, ${g * 0.65})`);
      grad.addColorStop(1, 'rgba(130, 220, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = g > 0.25 ? '#ffffe0' : 'rgba(145, 168, 130, 0.42)';
    ctx.beginPath();
    ctx.arc(f.x, f.y, g > 0.25 ? 2.4 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Scramble region on drag
let dragging = false;
function scrambleAt(e) {
  const x = e.clientX, y = e.clientY;
  for (let i = 0; i < flies.length; i++) {
    const f = flies[i];
    if ((f.x - x) ** 2 + (f.y - y) ** 2 < 110 * 110) {
      f.phase = Math.random();
      f.glow = 0.25;
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { dragging = true; scrambleAt(e); });
window.addEventListener('pointermove', (e) => { if (dragging) scrambleAt(e); });
window.addEventListener('pointerup', () => { dragging = false; });

document.getElementById('sl-radius').addEventListener('input', (e) => {
  visionRadius = Number(e.target.value);
  document.getElementById('val-radius').textContent = `${visionRadius} px`;
});
document.getElementById('sl-coupling').addEventListener('input', (e) => {
  coupling = Number(e.target.value);
  document.getElementById('val-coupling').textContent = coupling.toFixed(2);
});
document.getElementById('sl-count').addEventListener('input', (e) => {
  count = Number(e.target.value);
  document.getElementById('val-count').textContent = count;
  resetWorld();
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) step();
    if (++frame % 15 === 0) {
      const sync = Math.round(computeOrderParameter() * 100);
      shell.setMeta(`${flies.length} fireflies · ${sync}% synchronized`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
