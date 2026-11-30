import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

// Offscreen floodplain canvas for persistent geological scroll-bar scars & topographic contours
const scarCanvas = document.createElement('canvas');
const scarCtx = scarCanvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let nodes = [];
let oxbows = [];
let boulders = [];
let particles = [];

let erosionRate = 1.0;
let baseChannelWidth = 16;
let flowSpeed = 1.0;
let simStep = 0;
let totalCutoffs = 0;

const pointer = {
  down: false,
  x: 0,
  y: 0,
  prevX: 0,
  prevY: 0,
  startX: 0,
  startY: 0,
  moved: false,
};

function getScale() {
  return Math.max(0.58, Math.min(1.12, Math.min(W, H) / 620));
}

function getChannelWidth() {
  return baseChannelWidth * getScale();
}

function getSpacing() {
  return Math.max(5.5, 8.0 * getScale());
}

function drawTopographicBase() {
  scarCanvas.width = Math.max(1, Math.floor(W * dpr));
  scarCanvas.height = Math.max(1, Math.floor(H * dpr));
  scarCtx.save();
  scarCtx.scale(dpr, dpr);

  // Dark lush topographic floodplain gradient
  const bg = scarCtx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#091119');
  bg.addColorStop(0.5, '#0c161f');
  bg.addColorStop(1, '#091119');
  scarCtx.fillStyle = bg;
  scarCtx.fillRect(0, 0, W, H);

  // Subtle topographic valley contour lines
  scarCtx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
  scarCtx.lineWidth = 1;
  const bands = 10;
  for (let b = 0; b < bands; b++) {
    const yBase = ((b + 0.5) / bands) * H;
    scarCtx.beginPath();
    for (let x = 0; x <= W; x += 18) {
      const wave =
        Math.sin(x * 0.008 + b * 0.9) * 14 +
        Math.cos(x * 0.017 - b * 1.4) * 7;
      const y = yBase + wave;
      if (x === 0) scarCtx.moveTo(x, y);
      else scarCtx.lineTo(x, y);
    }
    scarCtx.stroke();
  }
  scarCtx.restore();
}

function stampMeanderScar() {
  if (nodes.length < 4) return;
  const cw = getChannelWidth();
  scarCtx.save();
  scarCtx.scale(dpr, dpr);
  scarCtx.lineCap = 'round';
  scarCtx.lineJoin = 'round';

  // Faint alluvial scroll-bar contour along the channel banks
  scarCtx.strokeStyle = 'rgba(45, 138, 168, 0.032)';
  scarCtx.lineWidth = cw * 1.45;
  scarCtx.beginPath();
  scarCtx.moveTo(nodes[0].x, nodes[0].y);
  for (let i = 1; i < nodes.length - 1; i++) {
    const mx = (nodes[i].x + nodes[i + 1].x) * 0.5;
    const my = (nodes[i].y + nodes[i + 1].y) * 0.5;
    scarCtx.quadraticCurveTo(nodes[i].x, nodes[i].y, mx, my);
  }
  scarCtx.stroke();

  scarCtx.strokeStyle = 'rgba(12, 24, 34, 0.05)';
  scarCtx.lineWidth = cw * 0.85;
  scarCtx.stroke();
  scarCtx.restore();
}

function initParticles() {
  particles = [];
  const count = Math.min(W, H) < 420 ? 130 : 240;
  for (let i = 0; i < count; i++) {
    particles.push({
      t: Math.random(), // normalized index along curve
      offset: (Math.random() - 0.5) * 0.72,
      speed: 0.7 + Math.random() * 0.65,
      size: 1.0 + Math.random() * 1.3,
    });
  }
}

function resetWorld() {
  oxbows = [];
  boulders = [];
  simStep = 0;
  totalCutoffs = 0;
  drawTopographicBase();

  const ds = getSpacing();
  const marginX = 24;
  const startX = -marginX;
  const endX = W + marginX;
  const count = Math.max(40, Math.ceil((endX - startX) / ds));
  const midY = H * 0.5;
  const amp = Math.min(H * 0.14, 72 * getScale());
  const phase = Math.random() * Math.PI * 2;

  nodes = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const x = startX + u * (endX - startX);
    const env = Math.sin(u * Math.PI); // taper perturbations at inlet/outlet
    const y =
      midY +
      env * (
        amp * Math.sin(u * Math.PI * 3.8 + phase) +
        amp * 0.42 * Math.sin(u * Math.PI * 7.2 - phase * 1.3) +
        amp * 0.16 * Math.cos(u * Math.PI * 11.5 + phase * 0.7)
      );
    nodes.push({ x, y });
  }

  resampleCurve();
  initParticles();

  // Warm-up evolution so rich asymmetric bends & meander scars appear immediately
  const warmup = 155;
  for (let i = 0; i < warmup; i++) {
    evolveRiver(true);
    if (i % 6 === 0) stampMeanderScar();
  }
  updateMeta();
}

function resampleCurve() {
  if (nodes.length < 3) return;
  const ds = getSpacing();
  const cumLen = [0];
  for (let i = 1; i < nodes.length; i++) {
    const d = Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y);
    cumLen.push(cumLen[i - 1] + d);
  }
  const totalLen = cumLen[cumLen.length - 1];
  if (totalLen < ds * 4) return;

  const targetCount = Math.max(24, Math.min(900, Math.round(totalLen / ds)));
  const resampled = [];
  let seg = 0;

  for (let k = 0; k <= targetCount; k++) {
    const targetDist = (k / targetCount) * totalLen;
    while (seg < cumLen.length - 2 && cumLen[seg + 1] < targetDist) {
      seg++;
    }
    const segLen = cumLen[seg + 1] - cumLen[seg] || 1;
    const f = Math.max(0, Math.min(1, (targetDist - cumLen[seg]) / segLen));
    resampled.push({
      x: nodes[seg].x + (nodes[seg + 1].x - nodes[seg].x) * f,
      y: nodes[seg].y + (nodes[seg + 1].y - nodes[seg].y) * f,
    });
  }
  nodes = resampled;
}

function detectNeckCutoffs() {
  const n = nodes.length;
  const cw = getChannelWidth();
  const ds = getSpacing();
  const minSep = Math.max(12, Math.round((cw * 3.8) / ds));
  const cutoffDist = cw * 1.18;
  const cutoffDist2 = cutoffDist * cutoffDist;

  for (let i = 4; i < n - minSep - 4; i++) {
    const a = nodes[i];
    for (let j = i + minSep; j < n - 4; j++) {
      const b = nodes[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < cutoffDist2) {
        // Pinch off loop i..j into a tranquil crescent oxbow lake
        const loopPts = nodes.slice(i, j + 1).map((p) => ({ x: p.x, y: p.y }));
        if (loopPts.length >= 10) {
          oxbows.push({
            pts: loopPts,
            width: cw,
            age: 0,
            maxAge: 2600,
          });
          if (oxbows.length > 18) oxbows.shift();
          totalCutoffs++;
        }

        // Splice river cleanly across the pinched neck
        const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
        nodes.splice(i + 1, j - i - 1, mid);

        // Local smoothing right around the newly formed cutoff neck
        for (let pass = 0; pass < 3; pass++) {
          for (let k = Math.max(2, i - 3); k < Math.min(nodes.length - 2, i + 5); k++) {
            nodes[k].x = nodes[k].x * 0.5 + (nodes[k - 1].x + nodes[k + 1].x) * 0.25;
            nodes[k].y = nodes[k].y * 0.5 + (nodes[k - 1].y + nodes[k + 1].y) * 0.25;
          }
        }
        resampleCurve();
        return; // Handle one cutoff per step
      }
    }
  }
}

function evolveRiver(isWarmup = false) {
  const n = nodes.length;
  if (n < 6) return;

  const ds = getSpacing();
  const cw = getChannelWidth();
  const kappa = new Float32Array(n);
  const nxArr = new Float32Array(n);
  const nyArr = new Float32Array(n);

  // 1. Compute local signed curvature and unit normal at each node
  for (let i = 1; i < n - 1; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const next = nodes[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;

    const t1x = v1x / l1, t1y = v1y / l1;
    const t2x = v2x / l2, t2y = v2y / l2;

    let tx = t1x + t2x;
    let ty = t1y + t2y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;

    nxArr[i] = -ty;
    nyArr[i] = tx;

    const cross = t1x * t2y - t1y * t2x;
    const avgL = 0.5 * (l1 + l2);
    // Clamp extreme sharp curvature spikes
    kappa[i] = Math.max(-0.18, Math.min(0.18, cross / avgL));
  }

  // 2. Downstream-lagged curvature (creates authentic asymmetric migrating meanders)
  const lagWindow = Math.max(6, Math.round((cw * 2.2) / ds));
  const decay = 1 / (lagWindow * 0.55);
  const rate = (isWarmup ? 1.35 : erosionRate) * 4.4 * getScale();

  const dxMove = new Float32Array(n);
  const dyMove = new Float32Array(n);

  const marginY = Math.max(28, H * 0.11);
  const fadeEdge = Math.max(40, W * 0.08);

  for (let i = 2; i < n - 2; i++) {
    let weightedSum = 0;
    let weightTotal = 0;
    const maxK = Math.min(i - 1, lagWindow);
    for (let k = 0; k <= maxK; k++) {
      const w = Math.exp(-k * decay);
      weightedSum += kappa[i - k] * w;
      weightTotal += w;
    }
    const lagged = weightTotal > 0 ? weightedSum / weightTotal : kappa[i];
    const R = 0.22 * kappa[i] + 0.78 * lagged;

    // Fade migration near left/right viewport boundaries so inlet & outlet stay anchored
    const px = nodes[i].x;
    const py = nodes[i].y;
    const leftEnv = Math.max(0, Math.min(1, px / fadeEdge));
    const rightEnv = Math.max(0, Math.min(1, (W - px) / fadeEdge));
    const edgeEnv = leftEnv * rightEnv;

    // Outer bank is in direction -sign(R) * normal
    let mx = -R * nxArr[i] * rate * edgeEnv;
    let my = -R * nyArr[i] * rate * edgeEnv;

    // Gentle valley wall containment (top/bottom)
    if (py < marginY) my += (marginY - py) * 0.045;
    else if (py > H - marginY) my -= (py - (H - marginY)) * 0.045;

    // Hard bedrock boulders force the river to deflect around them
    for (let b = 0; b < boulders.length; b++) {
      const br = boulders[b];
      const bx = px - br.x;
      const by = py - br.y;
      const d = Math.hypot(bx, by) || 0.1;
      const minD = br.r + cw * 0.85;
      if (d < minD) {
        const push = (minD - d) * 0.42;
        mx += (bx / d) * push;
        my += (by / d) * push;
      }
    }

    // Clamp single-step migration for smoothness
    const stepMag = Math.hypot(mx, my);
    const maxStep = ds * 0.24;
    if (stepMag > maxStep) {
      mx = (mx / stepMag) * maxStep;
      my = (my / stepMag) * maxStep;
    }

    dxMove[i] = mx;
    dyMove[i] = my;
  }

  for (let i = 2; i < n - 2; i++) {
    nodes[i].x += dxMove[i];
    nodes[i].y += dyMove[i];
  }

  // Pin endpoints cleanly
  nodes[0].x = -24;
  nodes[0].y = H * 0.5;
  nodes[n - 1].x = W + 24;
  nodes[n - 1].y = H * 0.5;

  // 3. Light Laplacian smoothing to prevent kinks while preserving large bends
  const smooth = 0.11;
  for (let i = 2; i < n - 2; i++) {
    const mx = (nodes[i - 1].x + nodes[i + 1].x) * 0.5;
    const my = (nodes[i - 1].y + nodes[i + 1].y) * 0.5;
    nodes[i].x += (mx - nodes[i].x) * smooth;
    nodes[i].y += (my - nodes[i].y) * smooth;
  }

  resampleCurve();
  detectNeckCutoffs();

  // Age oxbow lakes
  if (!isWarmup) {
    for (let i = oxbows.length - 1; i >= 0; i--) {
      oxbows[i].age++;
      if (oxbows[i].age > oxbows[i].maxAge) {
        oxbows.splice(i, 1);
      }
    }
  }
}

function updateParticles() {
  const n = nodes.length;
  if (n < 2) return;
  const dt = (0.0022 * flowSpeed) / Math.max(0.6, n / 120);
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.t += dt * p.speed;
    if (p.t >= 1) {
      p.t -= 1;
      p.offset = (Math.random() - 0.5) * 0.72;
    }
  }
}

function computeSinuosity() {
  if (nodes.length < 2) return 1;
  let len = 0;
  for (let i = 1; i < nodes.length; i++) {
    len += Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y);
  }
  const straight = Math.hypot(
    nodes[nodes.length - 1].x - nodes[0].x,
    nodes[nodes.length - 1].y - nodes[0].y
  ) || 1;
  return len / straight;
}

function updateMeta() {
  const sin = computeSinuosity().toFixed(2);
  const oxLabel = totalCutoffs === 1 ? '1 oxbow' : `${totalCutoffs} oxbows`;
  shell.setMeta(`${oxLabel} · sinuosity ${sin}`);
}

function strokeSmoothPolyline(pts) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function draw() {
  ctx.save();
  ctx.scale(dpr, dpr);

  // 1. Floodplain + historical meander scars
  ctx.drawImage(scarCanvas, 0, 0, W, H);

  // 2. Tranquil oxbow lakes (slowly silting and fading into the floodplain)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < oxbows.length; i++) {
    const ox = oxbows[i];
    const life = Math.max(0, 1 - ox.age / ox.maxAge);
    const alpha = Math.pow(life, 0.75);

    // Dark marshy bank rim
    ctx.strokeStyle = `rgba(8, 28, 38, ${0.55 * alpha})`;
    ctx.lineWidth = ox.width * 1.18;
    strokeSmoothPolyline(ox.pts);

    // Serene turquoise-slate water body (shifts greener/darker as it silts)
    const r = Math.round(24 + 14 * alpha);
    const g = Math.round(92 + 62 * alpha);
    const b = Math.round(112 + 78 * alpha);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.72 * alpha})`;
    ctx.lineWidth = ox.width * 0.78;
    strokeSmoothPolyline(ox.pts);

    // Faint glassy reflection core
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.26 * alpha})`;
    ctx.lineWidth = ox.width * 0.25;
    strokeSmoothPolyline(ox.pts);
  }

  // 3. Main river channel
  const cw = getChannelWidth();
  if (nodes.length >= 2) {
    // Soft alluvial silt halo / point-bar rim
    ctx.strokeStyle = 'rgba(186, 168, 128, 0.14)';
    ctx.lineWidth = cw * 1.65;
    strokeSmoothPolyline(nodes);

    // Deep bank shadow
    ctx.strokeStyle = 'rgba(5, 18, 28, 0.85)';
    ctx.lineWidth = cw * 1.24;
    strokeSmoothPolyline(nodes);

    // Luminous turquoise-cyan river body
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = cw;
    strokeSmoothPolyline(nodes);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = cw * 0.66;
    strokeSmoothPolyline(nodes);

    // Bright thalweg current highlight
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
    ctx.lineWidth = cw * 0.24;
    strokeSmoothPolyline(nodes);
  }

  // 4. Animated flow particles drifting along the current
  const n = nodes.length;
  if (n >= 3) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const fIdx = p.t * (n - 2);
      const idx = Math.floor(fIdx);
      const frac = fIdx - idx;
      const a = nodes[idx];
      const b = nodes[idx + 1];
      const px = a.x + (b.x - a.x) * frac;
      const py = a.y + (b.y - a.y) * frac;
      const tx = b.x - a.x;
      const ty = b.y - a.y;
      const tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl;
      const ny = tx / tl;

      const x = px + nx * p.offset * cw * 0.45;
      const y = py + ny * p.offset * cw * 0.45;

      ctx.beginPath();
      ctx.arc(x, y, p.size * getScale(), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Bedrock boulders
  for (let i = 0; i < boulders.length; i++) {
    const br = boulders[i];
    const grad = ctx.createRadialGradient(
      br.x - br.r * 0.3, br.y - br.r * 0.3, br.r * 0.15,
      br.x, br.y, br.r
    );
    grad.addColorStop(0, '#525c70');
    grad.addColorStop(0.65, '#2b3242');
    grad.addColorStop(1, '#141822');

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function handleResize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
  resetWorld();
}

// Pointer interaction: click drops bedrock boulder, drag nudges river channel
canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.prevX = e.clientX;
  pointer.prevY = e.clientY;
  pointer.startX = e.clientX;
  pointer.startY = e.clientY;
  pointer.moved = false;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.down) return;
  const dx = e.clientX - pointer.prevX;
  const dy = e.clientY - pointer.prevY;
  pointer.prevX = e.clientX;
  pointer.prevY = e.clientY;
  pointer.x = e.clientX;
  pointer.y = e.clientY;

  if (Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) > 8) {
    pointer.moved = true;
  }

  if (pointer.moved) {
    const r = Math.max(48, getChannelWidth() * 3.8);
    const r2 = r * r;
    for (let i = 2; i < nodes.length - 2; i++) {
      const d2 = (nodes[i].x - pointer.x) ** 2 + (nodes[i].y - pointer.y) ** 2;
      if (d2 < r2) {
        const w = 1 - Math.sqrt(d2) / r;
        nodes[i].x += dx * w * 0.72;
        nodes[i].y += dy * w * 0.72;
      }
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (pointer.down && !pointer.moved) {
    const r = Math.max(12, 18 * getScale());
    if (boulders.length >= 10) boulders.shift();
    boulders.push({ x: e.clientX, y: e.clientY, r });
  }
  pointer.down = false;
  pointer.moved = false;
});

canvas.addEventListener('pointercancel', () => {
  pointer.down = false;
  pointer.moved = false;
});

// Controls
const slErosion = document.getElementById('sl-erosion');
const valErosion = document.getElementById('val-erosion');
slErosion.addEventListener('input', (e) => {
  erosionRate = Number(e.target.value);
  valErosion.textContent = erosionRate.toFixed(1);
});

const slWidth = document.getElementById('sl-width');
const valWidth = document.getElementById('val-width');
slWidth.addEventListener('input', (e) => {
  baseChannelWidth = Number(e.target.value);
  valWidth.textContent = baseChannelWidth;
});

const slFlow = document.getElementById('sl-flow');
const valFlow = document.getElementById('val-flow');
slFlow.addEventListener('input', (e) => {
  flowSpeed = Number(e.target.value);
  valFlow.textContent = flowSpeed.toFixed(1);
});

const shell = initShell({ onReset: resetWorld, slug: 'river-meanders' });
window.addEventListener('resize', handleResize);
handleResize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) {
      evolveRiver(false);
      updateParticles();
      simStep++;
      if (simStep % 8 === 0) stampMeanderScar();
      if (simStep % 15 === 0) updateMeta();
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
