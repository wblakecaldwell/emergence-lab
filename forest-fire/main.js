import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const offscreen = document.createElement('canvas');
const offCtx = offscreen.getContext('2d');

// Cell states
const EMPTY = 0;
const TREE = 1;
const FIRE = 2;
const ROCK = 3;

let W = 0, H = 0;
let cols = 220, rows = 140;
let state = new Uint8Array(0);
let nextState = new Uint8Array(0);
let age = new Uint8Array(0);   // TREE: maturity (0..255), FIRE: heat (1..5), EMPTY: ash glow (0..255)
let nextAge = new Uint8Array(0);
let imgData = null;

let growthRate = 0.012;
let lightningRate = 0.00018;
let brushMode = 'fire';

let dragging = false;
let frameCount = 0;
let canopyPct = 55;
let burningCount = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;

  const aspect = W / Math.max(1, H);
  rows = 140;
  cols = Math.max(140, Math.min(260, Math.round(rows * aspect)));

  offscreen.width = cols;
  offscreen.height = rows;
  imgData = offCtx.createImageData(cols, rows);

  resetWorld();
}

function resetWorld() {
  const total = cols * rows;
  state = new Uint8Array(total);
  nextState = new Uint8Array(total);
  age = new Uint8Array(total);
  nextAge = new Uint8Array(total);

  // Pre-seed ~56% forest with natural age variation
  for (let i = 0; i < total; i++) {
    if (Math.random() < 0.56) {
      state[i] = TREE;
      age[i] = 30 + ((Math.random() * 225) | 0);
    } else {
      state[i] = EMPTY;
      age[i] = 0;
    }
  }

  // Ignite a few initial sparks in dense regions so emerald + amber firefronts appear right away
  const sparkCoords = [
    [Math.floor(cols * 0.28), Math.floor(rows * 0.42)],
    [Math.floor(cols * 0.68), Math.floor(rows * 0.56)],
    [Math.floor(cols * 0.50), Math.floor(rows * 0.26)],
  ];
  for (const [sx, sy] of sparkCoords) {
    ignitePatch(sx, sy, 2);
  }

  // Run a few warmup steps so crackling firefronts are already alive on frame 1
  for (let k = 0; k < 10; k++) {
    step();
  }
  updateMeta();
}

function ignitePatch(cx, cy, rad) {
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > rad * rad) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
      const idx = y * cols + x;
      if (state[idx] === TREE) {
        state[idx] = FIRE;
        age[idx] = 5;
      }
    }
  }
}

function step() {
  let trees = 0;
  let fires = 0;
  const total = cols * rows;

  for (let y = 0; y < rows; y++) {
    const yUp = y > 0 ? (y - 1) * cols : -1;
    const yMid = y * cols;
    const yDn = y < rows - 1 ? (y + 1) * cols : -1;

    for (let x = 0; x < cols; x++) {
      const idx = yMid + x;
      const s = state[idx];

      if (s === ROCK) {
        nextState[idx] = ROCK;
        nextAge[idx] = age[idx];
        continue;
      }

      if (s === FIRE) {
        const heat = age[idx];
        if (heat > 1) {
          nextState[idx] = FIRE;
          nextAge[idx] = heat - 1;
          fires++;
        } else {
          // Decay into glowing charcoal ash
          nextState[idx] = EMPTY;
          nextAge[idx] = 220;
        }
        continue;
      }

      if (s === EMPTY) {
        const ash = age[idx];
        if (ash > 0) {
          // Ash cools into fertile dark soil before sprouting
          const cooled = ash > 14 ? ash - 14 : 0;
          nextState[idx] = EMPTY;
          nextAge[idx] = cooled;
        } else if (Math.random() < growthRate) {
          nextState[idx] = TREE;
          nextAge[idx] = 0;
          trees++;
        } else {
          nextState[idx] = EMPTY;
          nextAge[idx] = 0;
        }
        continue;
      }

      // s === TREE
      let ignited = false;
      // Check orthogonal neighbors (high ignition) and diagonals (slightly lower for smooth circular fronts)
      if (x > 0 && state[idx - 1] === FIRE && age[idx - 1] >= 3) ignited = true;
      else if (x < cols - 1 && state[idx + 1] === FIRE && age[idx + 1] >= 3) ignited = true;
      else if (yUp >= 0 && state[yUp + x] === FIRE && age[yUp + x] >= 3) ignited = true;
      else if (yDn >= 0 && state[yDn + x] === FIRE && age[yDn + x] >= 3) ignited = true;
      else if (Math.random() < 0.45) {
        if (yUp >= 0 && x > 0 && state[yUp + x - 1] === FIRE && age[yUp + x - 1] >= 4) ignited = true;
        else if (yUp >= 0 && x < cols - 1 && state[yUp + x + 1] === FIRE && age[yUp + x + 1] >= 4) ignited = true;
        else if (yDn >= 0 && x > 0 && state[yDn + x - 1] === FIRE && age[yDn + x - 1] >= 4) ignited = true;
        else if (yDn >= 0 && x < cols - 1 && state[yDn + x + 1] === FIRE && age[yDn + x + 1] >= 4) ignited = true;
      }

      if (ignited || Math.random() < lightningRate) {
        nextState[idx] = FIRE;
        nextAge[idx] = 5;
        fires++;
      } else {
        nextState[idx] = TREE;
        const a = age[idx];
        nextAge[idx] = a < 252 ? a + 2 : 255;
        trees++;
      }
    }
  }

  // Swap buffers
  const tmpS = state; state = nextState; nextState = tmpS;
  const tmpA = age; age = nextAge; nextAge = tmpA;

  canopyPct = Math.round((trees / total) * 100);
  burningCount = fires;
}

function draw() {
  const data = imgData.data;
  const total = cols * rows;

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const s = state[i];
    const a = age[i];

    if (s === TREE) {
      // Bright spring green (#74f29b) -> lush emerald (#16a34a) -> deep forest (#0f5132)
      const t = a / 255;
      if (t < 0.35) {
        const u = t / 0.35;
        data[p]     = (108 + (28 - 108) * u) | 0;
        data[p + 1] = (238 + (182 - 238) * u) | 0;
        data[p + 2] = (146 + (94 - 146) * u) | 0;
      } else {
        const u = (t - 0.35) / 0.65;
        data[p]     = (28 + (13 - 28) * u) | 0;
        data[p + 1] = (182 + (98 - 182) * u) | 0;
        data[p + 2] = (94 + (58 - 94) * u) | 0;
      }
      data[p + 3] = 255;
    } else if (s === FIRE) {
      // Intense yellow-white core -> blazing orange -> deep crimson ember
      if (a >= 5) {
        data[p] = 255; data[p + 1] = 246; data[p + 2] = 178;
      } else if (a === 4) {
        data[p] = 255; data[p + 1] = 178; data[p + 2] = 52;
      } else if (a === 3) {
        data[p] = 249; data[p + 1] = 115; data[p + 2] = 22;
      } else if (a === 2) {
        data[p] = 220; data[p + 1] = 58;  data[p + 2] = 24;
      } else {
        data[p] = 153; data[p + 1] = 27;  data[p + 2] = 27;
      }
      data[p + 3] = 255;
    } else if (s === ROCK) {
      const shade = 78 + (a % 28);
      data[p] = shade;
      data[p + 1] = shade + 6;
      data[p + 2] = shade + 16;
      data[p + 3] = 255;
    } else {
      // EMPTY soil with glowing charcoal ash decay -> fertile dark earth (#0c0e16)
      if (a > 0) {
        const t = a / 220;
        data[p]     = (12 + 78 * t * t) | 0;
        data[p + 1] = (14 + 26 * t * t) | 0;
        data[p + 2] = (22 + 12 * t) | 0;
      } else {
        data[p] = 12;
        data[p + 1] = 14;
        data[p + 2] = 22;
      }
      data[p + 3] = 255;
    }
  }

  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offscreen, 0, 0, W, H);
}

function applyBrush(clientX, clientY) {
  const cx = Math.floor((clientX / W) * cols);
  const cy = Math.floor((clientY / H) * rows);
  const rad = brushMode === 'rock' ? 3 : brushMode === 'fire' ? 4 : 6;

  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > rad * rad) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
      const idx = y * cols + x;

      if (brushMode === 'fire') {
        if (state[idx] === TREE || state[idx] === EMPTY) {
          state[idx] = FIRE;
          age[idx] = 5;
        }
      } else if (brushMode === 'tree') {
        if (state[idx] !== ROCK && Math.random() < 0.75) {
          state[idx] = TREE;
          age[idx] = (Math.random() * 80) | 0;
        }
      } else if (brushMode === 'rock') {
        state[idx] = ROCK;
        age[idx] = ((x * 17 + y * 31) & 31);
      }
    }
  }
}

function updateMeta() {
  const fExp = (lightningRate * 1e4).toFixed(1);
  shell.setMeta(`Canopy ${canopyPct}% · Active flames ${burningCount} · Lightning ${fExp}×10⁻⁴`);
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
  applyBrush(e.clientX, e.clientY);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  applyBrush(e.clientX, e.clientY);
});

canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });

const slGrowth = document.getElementById('sl-growth');
const valGrowth = document.getElementById('val-growth');
slGrowth.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  growthRate = pct / 100;
  valGrowth.textContent = `${pct.toFixed(1)}%`;
});

const slLightning = document.getElementById('sl-lightning');
const valLightning = document.getElementById('val-lightning');
slLightning.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  lightningRate = v * 1e-4;
  valLightning.textContent = `${v.toFixed(1)}×10⁻⁴`;
  updateMeta();
});

document.getElementById('brush-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  brushMode = btn.dataset.mode;
  document.querySelectorAll('#brush-chips .chip').forEach((c) => c.classList.toggle('active', c === btn));
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) {
      frameCount++;
      step();
      if (frameCount % 8 === 0) updateMeta();
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
