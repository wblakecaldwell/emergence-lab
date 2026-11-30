import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 2;
let GW = 0, GH = 0;
let grid;
let frozenCount = 0;
let maxRadius = 12;
let stickiness = 1.0;
let offCanvas, offCtx, imgData;
let cx = 0, cy = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  GW = Math.max(200, Math.floor(canvas.width / SCALE));
  GH = Math.max(150, Math.floor(canvas.height / SCALE));
  cx = Math.floor(GW * 0.5);
  cy = Math.floor(GH * 0.5);
  offCanvas = document.createElement('canvas');
  offCanvas.width = GW;
  offCanvas.height = GH;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(GW, GH);
  resetWorld();
}

function resetWorld() {
  grid = new Uint16Array(GW * GH);
  frozenCount = 0;
  maxRadius = 14;
  clearImage();
  freezeCell(cx, cy);
}

function clearImage() {
  const data = imgData.data;
  for (let i = 0; i < GW * GH; i++) {
    const o = i * 4;
    data[o] = 8; data[o + 1] = 11; data[o + 2] = 20; data[o + 3] = 255;
  }
}

function freezeCell(x, y) {
  if (x <= 1 || x >= GW - 2 || y <= 1 || y >= GH - 2) return;
  const idx = y * GW + x;
  if (grid[idx]) return;
  frozenCount++;
  grid[idx] = Math.min(65535, frozenCount);

  const d = Math.hypot(x - cx, y - cy);
  if (d + 14 > maxRadius) maxRadius = Math.min(Math.min(GW, GH) * 0.48, d + 14);

  const t = Math.min(1, frozenCount / 9000);
  const o = idx * 4;
  // Ice white core → glowing cyan → electric violet tips
  imgData.data[o] = Math.round(235 - t * 95);
  imgData.data[o + 1] = Math.round(248 - t * 110);
  imgData.data[o + 2] = 255;
  imgData.data[o + 3] = 255;
}

function hasNeighbor(x, y) {
  const i = y * GW + x;
  return grid[i - 1] || grid[i + 1] || grid[i - GW] || grid[i + GW];
}

function runWalkers() {
  const spawnR = Math.min(Math.min(GW, GH) * 0.48, maxRadius + 8);
  const killR = spawnR + 28;
  const walkersPerFrame = 45;

  for (let w = 0; w < walkersPerFrame; w++) {
    const a = Math.random() * Math.PI * 2;
    let x = Math.round(cx + Math.cos(a) * spawnR);
    let y = Math.round(cy + Math.sin(a) * spawnR);
    if (x < 2 || x >= GW - 2 || y < 2 || y >= GH - 2) continue;

    for (let s = 0; s < 900; s++) {
      const r = (Math.random() * 4) | 0;
      if (r === 0) x++;
      else if (r === 1) x--;
      else if (r === 2) y++;
      else y--;

      if (x < 2 || x >= GW - 2 || y < 2 || y >= GH - 2) break;
      const dist2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (dist2 > killR * killR) break;

      if (hasNeighbor(x, y)) {
        if (stickiness >= 0.99 || Math.random() < stickiness) {
          freezeCell(x, y);
          break;
        }
      }
    }
  }
}

function draw() {
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
}

canvas.addEventListener('pointerdown', (e) => {
  const gx = Math.floor(e.clientX / SCALE);
  const gy = Math.floor(e.clientY / SCALE);
  freezeCell(gx, gy);
});

document.getElementById('sl-stick').addEventListener('input', (e) => {
  stickiness = Number(e.target.value) / 100;
  document.getElementById('val-stick').textContent = `${e.target.value}%`;
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && frozenCount < 14000 && steps > 0) {
    for (let s = 0; s < steps; s++) runWalkers();
    if (++frame % 15 === 0) {
      shell.setMeta(`${frozenCount.toLocaleString()} frozen particles`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
