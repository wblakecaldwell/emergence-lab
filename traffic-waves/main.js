import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0;
let cars = [];
let carCount = 44;
let avEnabled = false;
const RING_LEN = 1000;
const MAX_V = 2.6;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
}

function resetWorld() {
  cars = [];
  for (let i = 0; i < carCount; i++) {
    cars.push({
      pos: (i / carCount) * RING_LEN,
      v: MAX_V * 0.78,
      braking: 0,
      isAV: i === 0 && avEnabled,
    });
  }
  // Trigger one tiny initial brake tap so the phantom jam emerges quickly
  if (cars.length > 0) cars[0].v = 0.25;
}

function step() {
  const n = cars.length;
  const minGap = 11.5;
  const safeGap = 24;

  for (let i = 0; i < n; i++) {
    const c = cars[i];
    const ahead = cars[(i + 1) % n];
    let gap = ahead.pos - c.pos;
    if (gap <= 0) gap += RING_LEN;

    c.isAV = i === 0 && avEnabled;

    if (c.isAV) {
      // Autonomous smoother car targets steady average speed & buffers big gaps
      const desired = Math.min(MAX_V * 0.72, Math.max(0.5, (gap - minGap) * 0.08));
      c.v += (desired - c.v) * 0.08;
      c.braking = 0;
    } else {
      // Human driver: mild over-reaction + slight noise
      const targetV = gap < minGap ? 0 : gap < safeGap ? MAX_V * ((gap - minGap) / (safeGap - minGap)) : MAX_V;
      if (targetV < c.v) {
        c.v += (targetV - c.v) * 0.24;
        c.braking = 1;
      } else {
        c.v += (targetV - c.v) * 0.045;
        c.braking *= 0.85;
      }
      c.v += (Math.random() - 0.5) * 0.035;
      if (c.v < 0) c.v = 0;
      if (c.v > MAX_V) c.v = MAX_V;
    }
  }

  for (let i = 0; i < n; i++) {
    cars[i].pos = (cars[i].pos + cars[i].v) % RING_LEN;
  }
}

function draw() {
  ctx.fillStyle = '#0b0d14';
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.52;
  const radius = Math.min(W, H) * 0.36;

  // Asphalt ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 44;
  ctx.strokeStyle = '#161a26';
  ctx.stroke();

  // Dashed lane divider
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.setLineDash([12, 14]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();
  ctx.restore();

  // Inner/outer road edges
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath(); ctx.arc(cx, cy, radius - 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, radius + 22, 0, Math.PI * 2); ctx.stroke();

  // Draw cars
  let avgV = 0;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    avgV += c.v;
    const ang = (c.pos / RING_LEN) * Math.PI * 2 - Math.PI * 0.5;
    const x = cx + Math.cos(ang) * radius;
    const y = cy + Math.sin(ang) * radius;
    const ratio = c.v / MAX_V;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI * 0.5);

    if (c.isAV) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#38bdf8';
    } else if (ratio < 0.35) {
      ctx.shadowColor = '#ff4d4d';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ff595e';
    } else if (ratio < 0.72) {
      ctx.fillStyle = '#ffca3a';
    } else {
      ctx.fillStyle = '#63f5b0';
    }

    ctx.beginPath();
    ctx.roundRect(-9, -4.5, 18, 9, 3);
    ctx.fill();

    // Brake lights
    if (ratio < 0.45 && !c.isAV) {
      ctx.fillStyle = '#ff1e42';
      ctx.fillRect(-10, -4, 2.5, 8);
    }
    ctx.restore();
  }

  // Center flow readout
  const flowPct = Math.round((avgV / (cars.length * MAX_V)) * 100);
  ctx.fillStyle = 'rgba(240, 244, 252, 0.82)';
  ctx.font = '500 28px "Iowan Old Style", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${flowPct}%`, cx, cy - 4);
  ctx.fillStyle = 'rgba(200, 210, 230, 0.55)';
  ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('AVERAGE RING FLOW', cx, cy + 16);
}

// Click to tap brakes on the nearest car
canvas.addEventListener('pointerdown', (e) => {
  const cx = W * 0.5, cy = H * 0.52;
  let ang = Math.atan2(e.clientY - cy, e.clientX - cx) + Math.PI * 0.5;
  if (ang < 0) ang += Math.PI * 2;
  const targetPos = (ang / (Math.PI * 2)) * RING_LEN;

  let best = 0, bestD = 9999;
  for (let i = 0; i < cars.length; i++) {
    let d = Math.abs(cars[i].pos - targetPos);
    if (d > RING_LEN * 0.5) d = RING_LEN - d;
    if (d < bestD) { bestD = d; best = i; }
  }
  cars[best].v = 0.05;
});

document.getElementById('sl-cars').addEventListener('input', (e) => {
  carCount = Number(e.target.value);
  document.getElementById('val-cars').textContent = carCount;
  resetWorld();
});

const btnAv = document.getElementById('btn-av');
btnAv.addEventListener('click', () => {
  avEnabled = !avEnabled;
  btnAv.classList.toggle('active', avEnabled);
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
    for (let s = 0; s < steps; s++) step();
    if (++frame % 20 === 0) {
      shell.setMeta(`${cars.length} cars · ${avEnabled ? '1 autonomous smoother active' : 'human drivers only'}`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
