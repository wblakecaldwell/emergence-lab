import { initShell, fitCanvas } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const PRESETS = [
  { rule: 110, name: 'Turing Complete', seed: 'random' },
  { rule: 30, name: 'Chaos', seed: 'single' },
  { rule: 90, name: 'Sierpinski', seed: 'single' },
  { rule: 184, name: 'Traffic', seed: 'random' },
  { rule: 73, name: 'Walls', seed: 'random' },
];

// Luminous palette keyed by the 3-bit neighborhood pattern (0..7) that birthed an active cell
// Packed as [R, G, B]
const PATTERN_COLORS = [
  [245, 158, 11],  // 000 -> warm amber
  [103, 232, 249], // 001 -> glacier cyan
  [232, 121, 249], // 010 -> neon orchid
  [192, 132, 252], // 011 -> bright lilac
  [56, 189, 248],  // 100 -> sky cyan
  [251, 191, 36],  // 101 -> luminous gold
  [167, 139, 250], // 110 -> electric violet
  [139, 92, 246],  // 111 -> deep amethyst
];

const BG_COLOR = [10, 11, 22];
const ECHO_COLOR = [23, 21, 46]; // subtle phosphor afterglow when cell directly above was 1

// Offscreen pixel buffer (1 pixel per CA cell, blitted crisp)
const gridCanvas = document.createElement('canvas');
const gridCtx = gridCanvas.getContext('2d');
let imgData = null;

let W = 0;
let H = 0;
let dpr = 1;
let cellSize = 4;
let cols = 0;
let rows = 0;

let stateBuf = null; // Uint8Array(rows * cols)
let patBuf = null;   // Uint8Array(rows * cols)
let head = 0;        // Ring-buffer index of top-most visible row

let rule = 110;
let seedMode = 'random';
let scrollSpeed = 1.0;
let scrollAccum = 0;
let sparks = [];     // Visual ripple indicators when user injects a burst

function ruleBinary(r) {
  return r.toString(2).padStart(8, '0');
}

function getPreset(r) {
  return PRESETS.find((p) => p.rule === r) || null;
}

function updateUI() {
  const bin = ruleBinary(rule);
  const preset = getPreset(rule);
  const label = preset ? preset.name : 'Custom Rule';

  document.getElementById('val-preset').textContent = `Rule ${rule}`;
  document.getElementById('val-bits').textContent = bin;
  document.getElementById('val-seed').textContent =
    seedMode === 'single' ? 'Single Pixel' : 'Random Soup';

  document.querySelectorAll('#preset-chips .chip').forEach((chip) => {
    chip.classList.toggle('active', Number(chip.dataset.rule) === rule);
  });
  document.querySelectorAll('#seed-chips .chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.seed === seedMode);
  });

  document.querySelectorAll('#rule-grid .rule-bit').forEach((btn) => {
    const bit = Number(btn.dataset.bit);
    const on = Boolean((rule >> bit) & 1);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  });

  shell.setMeta(`Rule ${rule} · ${label} · ${bin}`);
}

function buildRuleGrid() {
  const grid = document.getElementById('rule-grid');
  grid.innerHTML = '';
  for (let bit = 7; bit >= 0; bit--) {
    const b2 = (bit >> 2) & 1;
    const b1 = (bit >> 1) & 1;
    const b0 = bit & 1;
    const code = `${b2}${b1}${b0}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rule-bit';
    btn.dataset.bit = String(bit);
    btn.title = `Neighborhood ${code} → toggle output bit`;
    btn.innerHTML = `
      <span class="rule-top">
        <span class="rule-cell${b2 ? ' on' : ''}"></span>
        <span class="rule-cell${b1 ? ' on' : ''}"></span>
        <span class="rule-cell${b0 ? ' on' : ''}"></span>
      </span>
      <span class="rule-out"></span>
      <span class="rule-code">${code}</span>
    `;
    btn.addEventListener('click', () => {
      rule ^= (1 << bit);
      updateUI();
    });
    grid.appendChild(btn);
  }
}

function computeNextRow(srcRow, dstRow) {
  const srcOff = srcRow * cols;
  const dstOff = dstRow * cols;

  for (let x = 0; x < cols; x++) {
    const l = stateBuf[srcOff + (x === 0 ? cols - 1 : x - 1)];
    const c = stateBuf[srcOff + x];
    const r = stateBuf[srcOff + (x === cols - 1 ? 0 : x + 1)];
    const pat = (l << 2) | (c << 1) | r;
    stateBuf[dstOff + x] = (rule >> pat) & 1;
    patBuf[dstOff + x] = pat;
  }
}

function advanceRow() {
  const prevRow = (head + rows - 1) % rows;
  computeNextRow(prevRow, head);
  head = (head + 1) % rows;
}

function seedAndPrefill() {
  if (cols <= 0 || rows <= 0) return;

  stateBuf.fill(0);
  patBuf.fill(0);
  head = 0;

  if (seedMode === 'single') {
    const mid = Math.floor(cols * 0.5);
    stateBuf[mid] = 1;
    patBuf[mid] = 2;
    for (let y = 1; y < rows; y++) {
      computeNextRow(y - 1, y);
    }
  } else {
    // Random soup with density tuned slightly for rich structure
    const density = rule === 184 ? 0.48 : 0.5;
    for (let x = 0; x < cols; x++) {
      const alive = Math.random() < density ? 1 : 0;
      stateBuf[x] = alive;
      patBuf[x] = alive ? 5 : 0;
    }
    // Fill visible rows
    for (let y = 1; y < rows; y++) {
      computeNextRow(y - 1, y);
    }
    // Warmup extra generations so gliders, lanes, and walls have already self-organized
    const warmup = Math.min(48, Math.floor(rows * 0.45));
    for (let w = 0; w < warmup; w++) {
      advanceRow();
    }
  }
}

function injectBurstAt(clientX) {
  if (cols <= 0 || rows <= 0) return;
  const cx = Math.max(0, Math.min(cols - 1, Math.floor((clientX / W) * cols)));
  const botRow = (head + rows - 1) % rows;
  const off = botRow * cols;

  // Inject an asymmetric spark burst so even symmetric rules spawn rich ripples
  const radius = Math.max(3, Math.min(7, Math.floor(cols * 0.025)));
  for (let dx = -radius; dx <= radius; dx++) {
    const x = (cx + dx + cols) % cols;
    const alive = (dx === 0 || Math.random() < 0.65) ? 1 : 0;
    stateBuf[off + x] = alive;
    patBuf[off + x] = alive ? 5 : 0;
  }

  sparks.push({ x: clientX, y: H - cellSize * 1.5, life: 1.0 });
  if (sparks.length > 10) sparks.shift();
}

function cycleClassicRule() {
  const idx = PRESETS.findIndex((p) => p.rule === rule);
  const next = PRESETS[(idx + 1) % PRESETS.length];
  rule = next.rule;
  seedMode = next.seed;
  seedAndPrefill();
  updateUI();
}

function renderGrid() {
  const data = imgData.data;

  for (let vy = 0; vy < rows; vy++) {
    const by = (head + vy) % rows;
    const prevBy = (head + vy - 1 + rows) % rows;
    const rowOff = by * cols;
    const prevOff = prevBy * cols;
    const isBottom = vy === rows - 1;
    // Slight vertical luminance lift toward the live leading edge at bottom
    const ageLift = 0.86 + (vy / rows) * 0.22;

    for (let x = 0; x < cols; x++) {
      const idx = (vy * cols + x) * 4;
      const alive = stateBuf[rowOff + x];

      if (alive) {
        const col = PATTERN_COLORS[patBuf[rowOff + x]];
        const boost = isBottom ? 1.22 : ageLift;
        data[idx] = Math.min(255, (col[0] * boost) | 0);
        data[idx + 1] = Math.min(255, (col[1] * boost) | 0);
        data[idx + 2] = Math.min(255, (col[2] * boost) | 0);
        data[idx + 3] = 255;
      } else if (vy > 0 && stateBuf[prevOff + x]) {
        data[idx] = ECHO_COLOR[0];
        data[idx + 1] = ECHO_COLOR[1];
        data[idx + 2] = ECHO_COLOR[2];
        data[idx + 3] = 255;
      } else {
        data[idx] = BG_COLOR[0];
        data[idx + 1] = BG_COLOR[1];
        data[idx + 2] = BG_COLOR[2];
        data[idx + 3] = 255;
      }
    }
  }

  gridCtx.putImageData(imgData, 0, 0);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(gridCanvas, 0, 0, W, H);

  // Subtle glowing scanline along the active bottom frontier
  const frontierGrad = ctx.createLinearGradient(0, H - 14, 0, H);
  frontierGrad.addColorStop(0, 'rgba(167, 139, 250, 0)');
  frontierGrad.addColorStop(1, 'rgba(167, 139, 250, 0.14)');
  ctx.fillStyle = frontierGrad;
  ctx.fillRect(0, H - 14, W, 14);

  // Expanding ripple rings where the user injected seed bursts
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.life -= 0.045;
    if (sp.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    const r = (1 - sp.life) * 34 + 6;
    ctx.strokeStyle = `rgba(251, 191, 36, ${(sp.life * 0.75).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function resize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  cellSize = Math.min(W, H) < 420 ? 3 : 4;
  cols = Math.max(40, Math.ceil(W / cellSize));
  rows = Math.max(40, Math.ceil(H / cellSize));

  gridCanvas.width = cols;
  gridCanvas.height = rows;
  imgData = gridCtx.createImageData(cols, rows);
  stateBuf = new Uint8Array(rows * cols);
  patBuf = new Uint8Array(rows * cols);

  seedAndPrefill();
  updateUI();
}

// Pointer interactions: click/drag injects seed burst, double-click cycles classic rules
let dragging = false;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  injectBurstAt(e.clientX);
});
canvas.addEventListener('pointermove', (e) => {
  if (dragging) injectBurstAt(e.clientX);
});
window.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('dblclick', () => {
  cycleClassicRule();
});

// Control panel bindings
document.querySelectorAll('#preset-chips .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const targetRule = Number(chip.dataset.rule);
    const preset = getPreset(targetRule);
    rule = targetRule;
    if (preset) seedMode = preset.seed;
    seedAndPrefill();
    updateUI();
  });
});

document.querySelectorAll('#seed-chips .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    seedMode = chip.dataset.seed;
    seedAndPrefill();
    updateUI();
  });
});

document.getElementById('sl-speed').addEventListener('input', (e) => {
  scrollSpeed = Number(e.target.value);
  document.getElementById('val-speed').textContent = `${scrollSpeed.toFixed(2).replace(/\.00$/, '.0')}×`;
});

buildRuleGrid();
const shell = initShell({ onReset: seedAndPrefill });
window.addEventListener('resize', resize);
resize();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(48, Math.max(8, now - lastTime));
  lastTime = now;

  if (!shell.isPaused()) {
    // At 1.0x speed, advance ~24 rows/sec for silky-smooth, legible spacetime scrolling
    scrollAccum += (dt / 1000) * 24 * scrollSpeed;
    const steps = Math.min(8, Math.floor(scrollAccum));
    if (steps > 0) {
      scrollAccum -= steps;
      for (let i = 0; i < steps; i++) {
        advanceRow();
      }
    }
  }

  renderGrid();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
