import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 3;
let GW = 0, GH = 0;
let homePher, foodPher, foodGrid, wallGrid;
let imgData, offCanvas, offCtx;

let ants = [];
let antCount = 650;
let evapRate = 0.992;
let tool = 'food';
let delivered = 0;
let nestX = 0, nestY = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  GW = Math.max(120, Math.floor(canvas.width / SCALE));
  GH = Math.max(80, Math.floor(canvas.height / SCALE));
  offCanvas = document.createElement('canvas');
  offCanvas.width = GW;
  offCanvas.height = GH;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(GW, GH);
  resetWorld();
}

function resetWorld() {
  homePher = new Float32Array(GW * GH);
  foodPher = new Float32Array(GW * GH);
  foodGrid = new Float32Array(GW * GH);
  wallGrid = new Uint8Array(GW * GH);
  delivered = 0;

  nestX = Math.floor(GW * 0.5);
  nestY = Math.floor(GH * 0.5);

  // Place 4 organic food clusters around the nest
  const clusters = [
    [0.2, 0.28, 13],
    [0.82, 0.26, 13],
    [0.78, 0.76, 13],
    [0.22, 0.74, 12],
  ];
  for (const [fx, fy, r] of clusters) {
    paintCircle(foodGrid, Math.floor(GW * fx), Math.floor(GH * fy), r, 1.0, false);
  }

  // Place two curved obstacle rocks so ants route around them
  paintArcWall(nestX - GW * 0.16, nestY - GH * 0.1, Math.min(GW, GH) * 0.11, -0.4, 1.2);
  paintArcWall(nestX + GW * 0.16, nestY + GH * 0.08, Math.min(GW, GH) * 0.11, 2.5, 4.1);

  spawnAnts(antCount);
}

function paintArcWall(cx, cy, radius, a0, a1) {
  for (let a = a0; a <= a1; a += 0.04) {
    const x = Math.round(cx + Math.cos(a) * radius);
    const y = Math.round(cy + Math.sin(a) * radius);
    paintCircle(wallGrid, x, y, 3, 1, true);
  }
}

function paintCircle(grid, cx, cy, r, val, isWall) {
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const y = cy + dy;
    if (y < 2 || y >= GH - 2) continue;
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx;
      if (x < 2 || x >= GW - 2) continue;
      if (dx * dx + dy * dy <= r2) {
        const idx = y * GW + x;
        if (isWall) {
          const dNest = (x - nestX) ** 2 + (y - nestY) ** 2;
          if (dNest > 100) {
            grid[idx] = val;
            foodGrid[idx] = 0;
          }
        } else {
          if (!wallGrid[idx]) grid[idx] = val;
        }
      }
    }
  }
}

function spawnAnts(n) {
  ants = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    ants.push({
      x: nestX + Math.cos(a) * (Math.random() * 6),
      y: nestY + Math.sin(a) * (Math.random() * 6),
      angle: a,
      hasFood: false,
      strength: 1.0,
    });
  }
}

function sense(grid, x, y, angle, dist) {
  const sx = Math.round(x + Math.cos(angle) * dist);
  const sy = Math.round(y + Math.sin(angle) * dist);
  if (sx < 1 || sx >= GW - 1 || sy < 1 || sy >= GH - 1) return -1;
  const idx = sy * GW + sx;
  if (wallGrid[idx]) return -1;
  return grid[idx];
}

function step() {
  const sensorAngle = 0.52;
  const sensorDist = 5.5;
  const speed = 1.25;

  for (let i = 0; i < ants.length; i++) {
    const ant = ants[i];
    const targetPher = ant.hasFood ? homePher : foodPher;

    const f = sense(targetPher, ant.x, ant.y, ant.angle, sensorDist);
    const l = sense(targetPher, ant.x, ant.y, ant.angle - sensorAngle, sensorDist);
    const r = sense(targetPher, ant.x, ant.y, ant.angle + sensorAngle, sensorDist);

    if (f > l && f > r) {
      ant.angle += (Math.random() - 0.5) * 0.14;
    } else if (l > r && l > 0.002) {
      ant.angle -= 0.28 + Math.random() * 0.08;
    } else if (r > l && r > 0.002) {
      ant.angle += 0.28 + Math.random() * 0.08;
    } else {
      ant.angle += (Math.random() - 0.5) * 0.45;
    }

    // Gentle homing bias when carrying food near nest
    if (ant.hasFood) {
      const dx = nestX - ant.x;
      const dy = nestY - ant.y;
      if (dx * dx + dy * dy < 32 * 32) {
        const toNest = Math.atan2(dy, dx);
        let diff = toNest - ant.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ant.angle += diff * 0.22;
      }
    }

    const nx = ant.x + Math.cos(ant.angle) * speed;
    const ny = ant.y + Math.sin(ant.angle) * speed;
    const gx = Math.round(nx);
    const gy = Math.round(ny);

    if (gx < 2 || gx >= GW - 2 || gy < 2 || gy >= GH - 2 || wallGrid[gy * GW + gx]) {
      ant.angle += Math.PI * (0.65 + Math.random() * 0.7);
      continue;
    }

    ant.x = nx;
    ant.y = ny;
    const idx = gy * GW + gx;

    // Deposit pheromone
    ant.strength *= 0.9965;
    if (ant.hasFood) {
      foodPher[idx] = Math.min(1, foodPher[idx] + 0.55 * ant.strength);
      const dNest = (ant.x - nestX) ** 2 + (ant.y - nestY) ** 2;
      if (dNest < 42) {
        ant.hasFood = false;
        ant.angle += Math.PI;
        ant.strength = 1.0;
        delivered++;
      }
    } else {
      homePher[idx] = Math.min(1, homePher[idx] + 0.35 * ant.strength);
      if (foodGrid[idx] > 0.05) {
        foodGrid[idx] = Math.max(0, foodGrid[idx] - 0.14);
        ant.hasFood = true;
        ant.angle += Math.PI;
        ant.strength = 1.0;
      }
    }
  }

  // Evaporate pheromones
  const len = GW * GH;
  for (let i = 0; i < len; i++) {
    homePher[i] *= evapRate;
    foodPher[i] *= evapRate;
    if (homePher[i] < 0.002) homePher[i] = 0;
    if (foodPher[i] < 0.002) foodPher[i] = 0;
  }
}

function draw() {
  const data = imgData.data;
  const len = GW * GH;

  for (let i = 0; i < len; i++) {
    const o = i * 4;
    if (wallGrid[i]) {
      data[o] = 44;
      data[o + 1] = 48;
      data[o + 2] = 62;
      data[o + 3] = 255;
      continue;
    }
    const hp = homePher[i];
    const fp = foodPher[i];
    const fd = foodGrid[i];

    let r = 11 + hp * 24 + fp * 245;
    let g = 13 + hp * 88 + fp * 135 + fd * 215;
    let b = 21 + hp * 165 + fp * 35 + fd * 95;

    data[o] = r > 255 ? 255 : r;
    data[o + 1] = g > 255 ? 255 : g;
    data[o + 2] = b > 255 ? 255 : b;
    data[o + 3] = 255;
  }

  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);

  // Draw nest glow
  const nx = nestX * SCALE;
  const ny = nestY * SCALE;
  const grad = ctx.createRadialGradient(nx, ny, 3, nx, ny, 24);
  grad.addColorStop(0, 'rgba(255, 220, 150, 0.95)');
  grad.addColorStop(0.5, 'rgba(180, 115, 55, 0.55)');
  grad.addColorStop(1, 'rgba(180, 115, 55, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(nx, ny, 24, 0, Math.PI * 2);
  ctx.fill();

  // Draw ants
  for (let i = 0; i < ants.length; i++) {
    const a = ants[i];
    ctx.fillStyle = a.hasFood ? '#ffe082' : '#d8e1f0';
    ctx.fillRect(a.x * SCALE - 1, a.y * SCALE - 1, 2.5, 2.5);
  }
}

// Pointer interaction
let drawing = false;
function handlePointer(e) {
  const gx = Math.floor(e.clientX / SCALE);
  const gy = Math.floor(e.clientY / SCALE);
  if (tool === 'food') {
    paintCircle(foodGrid, gx, gy, 7, 1.0, false);
  } else if (tool === 'wall') {
    paintCircle(wallGrid, gx, gy, 4, 1, true);
  } else {
    paintCircle(wallGrid, gx, gy, 7, 0, true);
    paintCircle(foodGrid, gx, gy, 7, 0, false);
  }
}

canvas.addEventListener('pointerdown', (e) => { drawing = true; handlePointer(e); });
window.addEventListener('pointermove', (e) => { if (drawing) handlePointer(e); });
window.addEventListener('pointerup', () => { drawing = false; });

// UI bindings
document.querySelectorAll('#tool-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#tool-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    tool = btn.dataset.tool;
  });
});

document.getElementById('sl-ants').addEventListener('input', (e) => {
  antCount = Number(e.target.value);
  document.getElementById('val-ants').textContent = antCount;
  spawnAnts(antCount);
});

document.getElementById('sl-evap').addEventListener('input', (e) => {
  evapRate = Number(e.target.value);
  document.getElementById('val-evap').textContent = evapRate.toFixed(3);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 2);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) step();
    if (++frame % 20 === 0) {
      shell.setMeta(`${ants.length} ants · ${delivered} food delivered`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
