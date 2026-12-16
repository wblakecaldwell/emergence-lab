import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const SCALE = 4;
let W = 0, H = 0;

// Two layers on a toroidal grid:
//   grass[i]  0 = bare soil, 1 = grass
//   animal[i] 0 = empty, 1 = rabbit, 2 = fox  (at most one animal per cell)
// Each animal carries an energy budget in energy[i].
const RABBIT = 1, FOX = 2;
let grass, animal, energy, moved, order, nbr;
let stepId = 0;
let offCanvas, offCtx, imgData;
let grassGrow = 0.08;
let dropMode = 'fox';

// Tuned in a parameter sweep so all three species coexist across the
// regrowth slider on phone- and desktop-sized grids.
const RABBIT_GAIN = 4;        // energy from eating one grass cell
const RABBIT_BREED = 0.08;    // chance per step to split into two
const FOX_GAIN = 20;          // energy from eating one rabbit
const FOX_BREED = 0.05;       // chance per step to split into two
const MAX_ENERGY = 200;
const SEED_FACTOR = 0.1;      // regrowth with no grass nearby, relative to the slider
// A trickle of newcomers so a local wipe-out can always be recolonized,
// the same role the old spontaneous grass seeding played. Per cell per step.
const RABBIT_IMMIGRATION = 2e-5;
const FOX_IMMIGRATION = 1e-5;

const NB_X = [-1, 0, 1, 1, 1, 0, -1, -1];
const NB_Y = [-1, -1, -1, 0, 1, 1, 1, 0];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = Math.max(100, Math.floor(canvas.width / SCALE));
  H = Math.max(70, Math.floor(canvas.height / SCALE));
  const n = W * H;
  grass = new Uint8Array(n);
  animal = new Uint8Array(n);
  energy = new Int16Array(n);
  moved = new Uint32Array(n);
  stepId = 0;

  // Neighbor table (8 per cell, wrapping) and a shuffled visiting order so
  // agents don't all sweep the same direction.
  nbr = new Int32Array(n * 8);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const base = (y * W + x) * 8;
      for (let d = 0; d < 8; d++) {
        nbr[base + d] = ((y + NB_Y[d] + H) % H) * W + ((x + NB_X[d] + W) % W);
      }
    }
  }
  order = new Int32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const t = order[i]; order[i] = order[j]; order[j] = t;
  }

  offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(W, H);
  resetWorld();
}

function spawn(i, kind) {
  animal[i] = kind;
  const gain = kind === RABBIT ? RABBIT_GAIN : FOX_GAIN;
  energy[i] = 1 + ((Math.random() * 2 * gain) | 0);
  moved[i] = stepId;
}

function resetWorld() {
  for (let i = 0; i < grass.length; i++) {
    grass[i] = Math.random() < 0.5 ? 1 : 0;
    animal[i] = 0;
    energy[i] = 0;
    const r = Math.random();
    if (r < 0.01) spawn(i, FOX);
    else if (r < 0.09) spawn(i, RABBIT);
  }
}

function step() {
  const len = W * H;
  stepId++;

  // 1. Grass spreads into bare soil from a grassy neighbor (rarely from nowhere).
  //    Marked 2 first so new grass doesn't spread again in the same step.
  for (let i = 0; i < len; i++) {
    if (grass[i] === 0) {
      const j = nbr[i * 8 + ((Math.random() * 8) | 0)];
      const p = grass[j] === 1 ? grassGrow : grassGrow * SEED_FACTOR;
      if (Math.random() < p) grass[i] = 2;
    }
  }
  for (let i = 0; i < len; i++) if (grass[i] === 2) grass[i] = 1;

  // 2. Immigration trickle.
  const nr = (len * RABBIT_IMMIGRATION + Math.random()) | 0;
  const nf = (len * FOX_IMMIGRATION + Math.random()) | 0;
  for (let k = 0; k < nr; k++) {
    const i = (Math.random() * len) | 0;
    if (!animal[i]) { spawn(i, RABBIT); energy[i] = 2 * RABBIT_GAIN; }
  }
  for (let k = 0; k < nf; k++) {
    const i = (Math.random() * len) | 0;
    if (!animal[i]) { spawn(i, FOX); energy[i] = FOX_GAIN; }
  }

  // 3. Agents, in shuffled order, each act once per step:
  //    pay 1 energy to live, move to a neighbor (rabbits prefer grass, foxes
  //    pounce on rabbits), eat what's there, maybe split in two, starve at 0.
  const off = (Math.random() * len) | 0;
  for (let k = 0; k < len; k++) {
    let idx = k + off;
    if (idx >= len) idx -= len;
    const i = order[idx];
    const kind = animal[i];
    if (!kind || moved[i] === stepId) continue;

    let e = energy[i] - 1;
    if (e <= 0) { animal[i] = 0; energy[i] = 0; continue; }

    const base = i * 8;
    const o = (Math.random() * 8) | 0;
    let dest = -1, fallback = -1;
    for (let t = 0; t < 8; t++) {
      const j = nbr[base + ((o + t) & 7)];
      const a = animal[j];
      if (kind === RABBIT) {
        if (a) continue;
        if (grass[j]) { dest = j; break; }
        if (fallback < 0) fallback = j;
      } else {
        if (a === RABBIT) { dest = j; break; }
        if (!a && fallback < 0) fallback = j;
      }
    }
    if (dest < 0) dest = fallback;
    if (dest < 0) { energy[i] = e; moved[i] = stepId; continue; } // boxed in

    if (kind === RABBIT) {
      if (grass[dest]) { grass[dest] = 0; e += RABBIT_GAIN; }
    } else if (animal[dest] === RABBIT) {
      e += FOX_GAIN;
    }
    if (e > MAX_ENERGY) e = MAX_ENERGY;

    animal[dest] = kind;
    moved[dest] = stepId;
    if (e >= 2 && Math.random() < (kind === RABBIT ? RABBIT_BREED : FOX_BREED)) {
      // Leave an offspring behind, splitting the energy budget.
      const half = e >> 1;
      animal[i] = kind;
      energy[i] = half;
      moved[i] = stepId;
      e -= half;
    } else {
      animal[i] = 0;
      energy[i] = 0;
    }
    energy[dest] = e;
  }
  return len;
}

function draw() {
  const data = imgData.data;
  let rabbits = 0, foxes = 0;
  for (let i = 0; i < animal.length; i++) {
    const o = i * 4;
    const a = animal[i];
    if (a === FOX) {
      foxes++;
      data[o] = 250; data[o + 1] = 112; data[o + 2] = 52;
    } else if (a === RABBIT) {
      rabbits++;
      data[o] = 232; data[o + 1] = 244; data[o + 2] = 236;
    } else if (grass[i]) {
      data[o] = 36; data[o + 1] = 132; data[o + 2] = 72;
    } else {
      data[o] = 14; data[o + 1] = 17; data[o + 2] = 20;
    }
    data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
  return { rabbits, foxes };
}

let down = false;
function paint(e) {
  const gx = Math.floor((e.clientX / canvas.width) * W);
  const gy = Math.floor((e.clientY / canvas.height) * H);
  // Animals are sparser than grass, so drop them less densely.
  const density = dropMode === 'grass' ? 0.65 : dropMode === 'rabbit' ? 0.35 : 0.2;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      if (dx * dx + dy * dy <= 36 && Math.random() < density) {
        const i = ((gy + dy + H) % H) * W + ((gx + dx + W) % W);
        if (dropMode === 'grass') grass[i] = 1;
        else spawn(i, dropMode === 'fox' ? FOX : RABBIT);
      }
    }
  }
}
canvas.addEventListener('pointerdown', (e) => { down = true; paint(e); });
window.addEventListener('pointermove', (e) => { if (down) paint(e); });
window.addEventListener('pointerup', () => { down = false; });

document.querySelectorAll('#drop-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#drop-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    dropMode = btn.dataset.drop;
  });
});

document.getElementById('sl-grow').addEventListener('input', (e) => {
  grassGrow = Number(e.target.value);
  document.getElementById('val-grow').textContent = grassGrow.toFixed(2);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  const stats = draw();
  if (++frame % 15 === 0) {
    shell.setMeta(`${stats.rabbits.toLocaleString()} rabbits · ${stats.foxes.toLocaleString()} foxes`);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
