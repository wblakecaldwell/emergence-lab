import { initShell, fitCanvas } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const TYPES = {
  explorer: {
    label: 'Explorer',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    wire: '#bae6fd',
    crossed: true,
    excitatory: false,
  },
  love: {
    label: 'Love',
    color: '#f472b6',
    glow: 'rgba(244, 114, 182, 0.55)',
    wire: '#fbcfe8',
    crossed: false,
    excitatory: false,
  },
  aggression: {
    label: 'Aggression',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.6)',
    wire: '#fed7aa',
    crossed: true,
    excitatory: true,
  },
  fear: {
    label: 'Fear',
    color: '#a3e635',
    glow: 'rgba(163, 230, 53, 0.55)',
    wire: '#ecfccb',
    crossed: false,
    excitatory: true,
  },
};

const MIXED_POOL = [
  'explorer', 'explorer', 'explorer',
  'love', 'love',
  'aggression', 'aggression',
  'fear',
];

let W = 0;
let H = 0;
let dpr = 1;
let scale = 1;
let vehicles = [];
let bulbs = [];
let mode = 'mixed';
let speedMult = 1.0;
let simTime = 0;

// Drag / click interaction state
let dragBulb = null;
let dragOffsetX = 0;
let dragOffsetY = 0;
let pointerDownPos = null;
let pointerMoved = false;
let hoverBulb = null;

function vehicleCountForViewport() {
  return Math.min(W, H) < 420 ? 18 : 22;
}

function createInitialBulbs() {
  const cx = W * 0.5;
  const cy = H * 0.5;
  const rx = Math.min(W * 0.27, 250);
  const ry = Math.min(H * 0.24, 165);

  if (Math.min(W, H) < 420) {
    // 3 warm bulbs in a balanced triangle for compact/capture viewports
    return [
      { x: cx - rx * 0.95, y: cy + ry * 0.45, power: 1.0, phase: 0.0 },
      { x: cx + rx * 0.95, y: cy + ry * 0.35, power: 1.0, phase: 2.1 },
      { x: cx + rx * 0.05, y: cy - ry * 0.85, power: 1.05, phase: 4.2 },
    ];
  }
  // 4 bulbs arranged in an organic diamond-quad
  return [
    { x: cx - rx * 0.92, y: cy - ry * 0.42, power: 1.0, phase: 0.0 },
    { x: cx + rx * 0.88, y: cy - ry * 0.55, power: 1.0, phase: 1.6 },
    { x: cx - rx * 0.45, y: cy + ry * 0.78, power: 1.05, phase: 3.1 },
    { x: cx + rx * 0.78, y: cy + ry * 0.62, power: 0.95, phase: 4.7 },
  ];
}

function makeVehicle(index, total) {
  const type = mode === 'mixed'
    ? MIXED_POOL[index % MIXED_POOL.length]
    : mode;

  // Spread starting positions evenly around the arena with slight jitter
  const angle = (index / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
  const radX = W * (0.16 + Math.random() * 0.29);
  const radY = H * (0.16 + Math.random() * 0.29);
  const x = Math.max(24, Math.min(W - 24, W * 0.5 + Math.cos(angle) * radX));
  const y = Math.max(24, Math.min(H - 24, H * 0.5 + Math.sin(angle) * radY));

  return {
    x,
    y,
    theta: Math.random() * Math.PI * 2,
    type,
    sL: 0,
    sR: 0,
    vL: 1,
    vR: 1,
    trail: [],
    jitter: 0.92 + Math.random() * 0.16,
  };
}

function sampleLight(px, py) {
  const falloff = Math.max(85, Math.min(W, H) * 0.28);
  const f2 = falloff * falloff;
  let total = 0;
  for (let i = 0; i < bulbs.length; i++) {
    const b = bulbs[i];
    const dx = px - b.x;
    const dy = py - b.y;
    const d2 = dx * dx + dy * dy;
    total += (b.power * 1.45) / (1 + d2 / f2);
  }
  // Smooth saturation to [0, 1]
  return total / (1 + total * 0.65);
}

function stepSimulation(dt, recordTrail = true) {
  const stepScale = dt / 16.67;
  const sensorLen = 15 * scale;
  const sensorAngle = 0.48; // ~27.5 deg left/right of heading
  const axleWidth = 15 * scale;
  const bulbBounceR = 20 * scale;
  const maxTrail = Math.min(W, H) < 420 ? 28 : 38;

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];

    // Sensor positions in world space
    const cosL = Math.cos(v.theta - sensorAngle);
    const sinL = Math.sin(v.theta - sensorAngle);
    const cosR = Math.cos(v.theta + sensorAngle);
    const sinR = Math.sin(v.theta + sensorAngle);

    const sL = sampleLight(v.x + cosL * sensorLen, v.y + sinL * sensorLen);
    const sR = sampleLight(v.x + cosR * sensorLen, v.y + sinR * sensorLen);
    v.sL = sL;
    v.sR = sR;

    // Direct sensor-to-wheel wiring (no brain!)
    let wL = 0;
    let wR = 0;
    if (v.type === 'fear') {
      // Uncrossed excitatory: turns away and flees light
      wL = 0.55 + 3.25 * sL;
      wR = 0.55 + 3.25 * sR;
    } else if (v.type === 'aggression') {
      // Crossed excitatory: steers straight at light and accelerates
      wL = 0.65 + 3.35 * sR;
      wR = 0.65 + 3.35 * sL;
    } else if (v.type === 'love') {
      // Uncrossed inhibitory: turns toward light and slows to nestle beside it
      wL = Math.max(0.05, 2.35 - 2.35 * sL);
      wR = Math.max(0.05, 2.35 - 2.35 * sR);
    } else {
      // Explorer (crossed inhibitory): orbits gracefully between multiple light sources
      wL = Math.max(0.22, 2.55 - 2.15 * sR);
      wR = Math.max(0.22, 2.55 - 2.15 * sL);
    }

    v.vL = wL;
    v.vR = wR;

    const linVel = 0.5 * (wL + wR) * 1.15 * v.jitter * speedMult * scale;
    const angVel = ((wL - wR) / axleWidth) * 1.55 * speedMult;

    // Tiny organic noise so perfectly symmetric head-on approaches break gracefully
    v.theta += (angVel + (Math.random() - 0.5) * 0.012) * stepScale;
    v.x += Math.cos(v.theta) * linVel * stepScale;
    v.y += Math.sin(v.theta) * linVel * stepScale;

    // Soft physical bumper against bulbs so chargers ricochet & lovers nestle around glass
    for (let j = 0; j < bulbs.length; j++) {
      const b = bulbs[j];
      const dx = v.x - b.x;
      const dy = v.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < bulbBounceR) {
        const push = bulbBounceR - d;
        v.x += (dx / d) * push * 0.85;
        v.y += (dy / d) * push * 0.85;
        if (v.type === 'aggression') {
          // Glancing deflect so aggressive buggies ricochet into new charges
          v.theta += (dx * Math.sin(v.theta) - dy * Math.cos(v.theta) >= 0 ? 0.14 : -0.14);
        }
      }
    }

    // Gentle vehicle-vehicle separation so buggies don't stack
    const minSep = 19 * scale;
    for (let j = i + 1; j < vehicles.length; j++) {
      const o = vehicles[j];
      const dx = v.x - o.x;
      const dy = v.y - o.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < minSep * minSep) {
        const d = Math.sqrt(d2);
        const push = (minSep - d) * 0.18;
        const nx = dx / d;
        const ny = dy / d;
        v.x += nx * push;
        v.y += ny * push;
        o.x -= nx * push;
        o.y -= ny * push;
      }
    }

    // Wrap smoothly around arena edges (break trail on wrap)
    let wrapped = false;
    const pad = 18 * scale;
    if (v.x < -pad) { v.x = W + pad; wrapped = true; }
    else if (v.x > W + pad) { v.x = -pad; wrapped = true; }
    if (v.y < -pad) { v.y = H + pad; wrapped = true; }
    else if (v.y > H + pad) { v.y = -pad; wrapped = true; }

    if (recordTrail) {
      if (wrapped) {
        v.trail.push(null);
      }
      const last = v.trail[v.trail.length - 1];
      if (!last || Math.hypot(v.x - last.x, v.y - last.y) > 2.2) {
        v.trail.push({ x: v.x, y: v.y });
        if (v.trail.length > maxTrail) {
          v.trail.shift();
        }
      }
    }
  }
}

function updateMeta() {
  const modeLabel = mode === 'mixed' ? 'mixed personalities' : `${TYPES[mode].label.toLowerCase()} wiring`;
  shell.setMeta(`${vehicles.length} buggies · ${bulbs.length} light${bulbs.length === 1 ? '' : 's'} · ${modeLabel}`);
}

function resetWorld() {
  bulbs = createInitialBulbs();
  const total = vehicleCountForViewport();
  vehicles = [];
  for (let i = 0; i < total; i++) {
    vehicles.push(makeVehicle(i, total));
  }
  // Pre-warm so glowing trails and orbital/nestling behavior are already alive on frame 1
  for (let t = 0; t < 48; t++) {
    stepSimulation(16.67, t >= 14);
  }
  updateMeta();
}

const MODE_GUIDES = {
  mixed:
    '<strong>All 4 wirings active:</strong> solid chassis wires (+) accelerate wheels in bright light; dashed wires (−) brake them. Click any personality card below to isolate it.',
  fear:
    '<strong>Fear (Straight +):</strong> Left sensor drives Left wheel, Right drives Right. Whichever side is closer to a bulb spins faster, whipping the buggy away into the dark.',
  aggression:
    '<strong>Aggression (Crossed +):</strong> Left sensor drives Right wheel, Right drives Left. The farther wheel spins faster, turning the buggy straight toward the bulb at full speed.',
  love:
    '<strong>Love (Straight −):</strong> Left sensor slows Left wheel, Right slows Right. The closer wheel brakes, turning the buggy toward the bulb until it comes to rest gently beside it.',
  explorer:
    '<strong>Explorer (Crossed −):</strong> Left sensor slows Right wheel, Right slows Left. It curves lazily away from a bulb it approaches, wandering in figure-8 orbits between lights.',
};

function updateWiringGuide() {
  const guideEl = document.getElementById('wiring-guide');
  if (guideEl) guideEl.innerHTML = MODE_GUIDES[mode] || MODE_GUIDES.mixed;

  document.querySelectorAll('#emotion-legend .legend-card').forEach((card) => {
    const isThis = card.dataset.mode === mode;
    card.classList.toggle('is-active', isThis);
    card.classList.toggle('is-dim', mode !== 'mixed' && !isThis);
  });
}

function applyMode(nextMode) {
  mode = nextMode;
  document.getElementById('val-mode').textContent =
    mode === 'mixed' ? 'Mixed' : TYPES[mode].label;

  document.querySelectorAll('#mode-chips .chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.mode === mode);
  });

  for (let i = 0; i < vehicles.length; i++) {
    vehicles[i].type = mode === 'mixed'
      ? MIXED_POOL[i % MIXED_POOL.length]
      : mode;
    vehicles[i].trail = [];
  }
  updateWiringGuide();
  updateMeta();
}

function drawArenaGrid() {
  ctx.fillStyle = '#0b0d14';
  ctx.fillRect(0, 0, W, H);

  const spacing = Math.round(34 * scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  for (let x = (W % spacing) * 0.5; x < W; x += spacing) {
    for (let y = (H % spacing) * 0.5; y < H; y += spacing) {
      ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
  }
}

function drawBulbs() {
  const poolRadius = Math.max(120, Math.min(W, H) * 0.34);

  for (let i = 0; i < bulbs.length; i++) {
    const b = bulbs[i];
    const pulse = 1 + Math.sin(simTime * 0.0024 + b.phase) * 0.04;
    const rOuter = poolRadius * pulse;

    // Warm radial light pool
    const grad = ctx.createRadialGradient(b.x, b.y, 4 * scale, b.x, b.y, rOuter);
    grad.addColorStop(0, 'rgba(255, 232, 165, 0.42)');
    grad.addColorStop(0.22, 'rgba(251, 178, 76, 0.20)');
    grad.addColorStop(0.55, 'rgba(251, 146, 60, 0.065)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rOuter, 0, Math.PI * 2);
    ctx.fill();

    // Soft glass halo
    const bulbR = 11.5 * scale;
    ctx.strokeStyle = (b === dragBulb || b === hoverBulb)
      ? 'rgba(255, 240, 195, 0.85)'
      : 'rgba(253, 224, 142, 0.38)';
    ctx.lineWidth = (b === dragBulb || b === hoverBulb) ? 2 : 1.25;
    ctx.beginPath();
    ctx.arc(b.x, b.y, bulbR + 4.5 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing filament bulb core
    const coreGrad = ctx.createRadialGradient(b.x - 2 * scale, b.y - 2 * scale, 1, b.x, b.y, bulbR);
    coreGrad.addColorStop(0, '#fffef2');
    coreGrad.addColorStop(0.55, '#fde047');
    coreGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, bulbR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrails() {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const pts = v.trail;
    if (pts.length < 2) continue;

    const spec = TYPES[v.type];
    const baseWidth = 2.4 * scale;

    for (let j = 1; j < pts.length; j++) {
      const p0 = pts[j - 1];
      const p1 = pts[j];
      if (!p0 || !p1) continue;
      const t = j / pts.length;
      ctx.strokeStyle = spec.color;
      ctx.globalAlpha = t * t * 0.42;
      ctx.lineWidth = baseWidth * (0.4 + 0.6 * t);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawVehicles() {
  const s = scale;
  const bodyL = 18 * s;
  const bodyW = 12.5 * s;
  const wheelL = 7.5 * s;
  const wheelW = 3.2 * s;
  const antLen = 14.5 * s;
  const antSpread = 6.2 * s;

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const spec = TYPES[v.type];

    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(v.theta);

    // Subtle underglow
    ctx.shadowColor = spec.glow;
    ctx.shadowBlur = 10 * s;

    // Two rear/mid side wheels (left is -y, right is +y)
    ctx.fillStyle = '#181c2b';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    // Left wheel
    ctx.beginPath();
    ctx.roundRect(-bodyL * 0.36, -bodyW * 0.5 - wheelW * 0.85, wheelL, wheelW, 1.4 * s);
    ctx.fill();
    ctx.stroke();
    // Right wheel
    ctx.beginPath();
    ctx.roundRect(-bodyL * 0.36, bodyW * 0.5 - wheelW * 0.15, wheelL, wheelW, 1.4 * s);
    ctx.fill();
    ctx.stroke();

    // Sensor antennae stalks
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(bodyL * 0.36, -bodyW * 0.26);
    ctx.lineTo(antLen, -antSpread);
    ctx.moveTo(bodyL * 0.36, bodyW * 0.26);
    ctx.lineTo(antLen, antSpread);
    ctx.stroke();

    // Chassis hull
    ctx.fillStyle = '#141927';
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(-bodyL * 0.5, -bodyW * 0.5, bodyL, bodyW, 4.5 * s);
    ctx.fill();
    ctx.stroke();

    // Subtle colored hull tint
    ctx.fillStyle = spec.color;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.roundRect(-bodyL * 0.5, -bodyW * 0.5, bodyL, bodyW, 4.5 * s);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Glowing internal wiring diagram (crossed vs uncrossed, solid excitatory vs dashed inhibitory)
    const frontX = bodyL * 0.3;
    const backX = -bodyL * 0.22;
    const yL = -bodyW * 0.27;
    const yR = bodyW * 0.27;

    ctx.strokeStyle = spec.wire;
    ctx.lineWidth = 1.15 * s;
    if (!spec.excitatory) {
      ctx.setLineDash([2.2 * s, 1.8 * s]);
    }
    ctx.beginPath();
    if (spec.crossed) {
      ctx.moveTo(frontX, yL);
      ctx.lineTo(backX, yR);
      ctx.moveTo(frontX, yR);
      ctx.lineTo(backX, yL);
    } else {
      ctx.moveTo(frontX, yL);
      ctx.lineTo(backX, yL);
      ctx.moveTo(frontX, yR);
      ctx.lineTo(backX, yR);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Photosensitive sensor tips (glow brighter as they receive light)
    const tipR = 2.4 * s;
    const drawSensorTip = (sx, sy, intensity) => {
      const alpha = 0.35 + Math.min(1, intensity) * 0.65;
      ctx.fillStyle = `rgba(255, 240, 170, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, tipR * (0.9 + intensity * 0.35), 0, Math.PI * 2);
      ctx.fill();
    };
    drawSensorTip(antLen, -antSpread, v.sL);
    drawSensorTip(antLen, antSpread, v.sR);

    ctx.restore();
  }
}

function draw() {
  drawArenaGrid();
  drawBulbs();
  drawTrails();
  drawVehicles();
}

function findBulbAt(x, y) {
  const hitR = 28 * scale;
  let best = null;
  let bestD = hitR;
  for (let i = 0; i < bulbs.length; i++) {
    const d = Math.hypot(x - bulbs[i].x, y - bulbs[i].y);
    if (d < bestD) {
      bestD = d;
      best = bulbs[i];
    }
  }
  return best;
}

canvas.addEventListener('pointerdown', (e) => {
  const x = e.clientX;
  const y = e.clientY;
  pointerDownPos = { x, y };
  pointerMoved = false;

  const hit = findBulbAt(x, y);
  if (hit) {
    dragBulb = hit;
    dragOffsetX = hit.x - x;
    dragOffsetY = hit.y - y;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  }
});

canvas.addEventListener('pointermove', (e) => {
  const x = e.clientX;
  const y = e.clientY;

  if (dragBulb) {
    if (pointerDownPos && Math.hypot(x - pointerDownPos.x, y - pointerDownPos.y) > 5) {
      pointerMoved = true;
    }
    dragBulb.x = Math.max(24, Math.min(W - 24, x + dragOffsetX));
    dragBulb.y = Math.max(24, Math.min(H - 24, y + dragOffsetY));
    return;
  }

  hoverBulb = findBulbAt(x, y);
  canvas.style.cursor = hoverBulb ? 'grab' : 'crosshair';
});

function endPointer(e) {
  const x = e.clientX;
  const y = e.clientY;

  if (dragBulb) {
    // Quick tap on an existing bulb removes it (keep at least 1 bulb)
    if (!pointerMoved && bulbs.length > 1) {
      const idx = bulbs.indexOf(dragBulb);
      if (idx !== -1) {
        bulbs.splice(idx, 1);
        updateMeta();
      }
    }
    dragBulb = null;
    canvas.style.cursor = 'crosshair';
  } else if (pointerDownPos && !pointerMoved) {
    // Click empty space: add a warm bulb (max 7)
    if (bulbs.length >= 7) bulbs.shift();
    bulbs.push({
      x: Math.max(24, Math.min(W - 24, x)),
      y: Math.max(24, Math.min(H - 24, y)),
      power: 1.0,
      phase: Math.random() * Math.PI * 2,
    });
    updateMeta();
  }

  pointerDownPos = null;
  pointerMoved = false;
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', () => {
  dragBulb = null;
  pointerDownPos = null;
  pointerMoved = false;
  canvas.style.cursor = 'crosshair';
});

document.querySelectorAll('#mode-chips .chip').forEach((chip) => {
  chip.addEventListener('click', () => applyMode(chip.dataset.mode));
});

document.querySelectorAll('#emotion-legend .legend-card').forEach((card) => {
  card.addEventListener('click', () => {
    const target = card.dataset.mode;
    applyMode(mode === target ? 'mixed' : target);
  });
});

updateWiringGuide();

document.getElementById('sl-speed').addEventListener('input', (e) => {
  speedMult = Number(e.target.value);
  document.getElementById('val-speed').textContent = `${speedMult.toFixed(1)}×`;
});

function resize() {
  const prevW = W;
  const prevH = H;
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = Math.max(0.72, Math.min(1.06, Math.min(W, H) / 640));

  if (vehicles.length === 0) {
    resetWorld();
  } else if (prevW > 0 && prevH > 0) {
    const sx = W / prevW;
    const sy = H / prevH;
    for (const b of bulbs) {
      b.x *= sx;
      b.y *= sy;
    }
    for (const v of vehicles) {
      v.x *= sx;
      v.y *= sy;
      v.trail = [];
    }
  }
}

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(34, Math.max(8, now - lastTime));
  lastTime = now;
  simTime = now;

  if (!shell.isPaused()) {
    stepSimulation(dt, true);
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
