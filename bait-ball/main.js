import { initShell, fitCanvas, createFrameClock } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let scale = 1;

const FISH_COUNT = 320;
const PRED_TRAIL_LEN = 22;

let predatorCount = 2;
let schoolCohesion = 1.0;
let panicRadius = 110;

let fish = [];
let predators = [];
let motes = [];
let pulses = [];
let simTime = 0;

// Pointer acts as an extra predator when moving/dragging
const pointerPred = {
  active: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  lastMoveTime: 0,
};

// Spatial hash grid for fast O(N) boid neighbor queries
const grid = new Map();
let cellSize = 48;

function initMotes() {
  const count = Math.max(40, Math.min(90, Math.floor((W * H) / 14000)));
  motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: (0.6 + Math.random() * 1.4) * scale,
      alpha: 0.06 + Math.random() * 0.14,
      vy: -0.08 - Math.random() * 0.18,
      vx: (Math.random() - 0.5) * 0.12,
    });
  }
}

function makePredator(i, total) {
  const angle = (i / Math.max(1, total)) * Math.PI * 2 + 0.4;
  const dist = Math.min(W, H) * 0.34;
  const x = W * 0.5 + Math.cos(angle) * dist;
  const y = H * 0.5 + Math.sin(angle) * dist;
  const heading = angle + Math.PI * 0.85;
  const speed = 3.2 * scale;
  const trail = [];
  for (let t = 0; t < PRED_TRAIL_LEN; t++) {
    trail.push(x, y);
  }
  return {
    x,
    y,
    vx: Math.cos(heading) * speed,
    vy: Math.sin(heading) * speed,
    heading,
    lunge: 0,
    tailPhase: Math.random() * Math.PI * 2,
    trail,
    trailHead: 0,
  };
}

function syncPredatorCount() {
  while (predators.length < predatorCount) {
    predators.push(makePredator(predators.length, predatorCount));
  }
  if (predators.length > predatorCount) {
    predators.length = predatorCount;
  }
  shell.setMeta(`${FISH_COUNT} sardines · ${predatorCount} ${predatorCount === 1 ? 'predator' : 'predators'} · fountain evasion`);
}

function resetWorld() {
  simTime = 0;
  fish = [];
  pulses = [];
  const cx = W * 0.5;
  const cy = H * 0.5;
  const ringR = Math.min(W, H) * 0.21;

  for (let i = 0; i < FISH_COUNT; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = ringR * (0.28 + Math.sqrt(Math.random()) * 0.85);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    // Initial swirling tangential velocity forms an instant toroidal bait ball
    const tangent = a + Math.PI * 0.5 + (Math.random() - 0.5) * 0.35;
    const sp = (2.1 + Math.random() * 0.7) * scale;
    fish.push({
      x,
      y,
      vx: Math.cos(tangent) * sp,
      vy: Math.sin(tangent) * sp,
      panic: 0,
      shimmer: Math.random() * Math.PI * 2,
      size: (0.85 + Math.random() * 0.3) * scale,
    });
  }

  predators = [];
  for (let i = 0; i < predatorCount; i++) {
    predators.push(makePredator(i, predatorCount));
  }

  // Warmup so the bait ball torus & predator fountain split are immediately dramatic
  for (let k = 0; k < 65; k++) {
    stepSimulation(true);
  }
}

function resize() {
  const fitted = fitCanvas(canvas, 2);
  const prevW = W;
  const prevH = H;
  W = fitted.width;
  H = fitted.height;
  dpr = fitted.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  scale = Math.max(0.56, Math.min(1.12, Math.min(W, H) / 620));
  cellSize = Math.max(28, Math.round(48 * scale));
  initMotes();

  if (fish.length === 0) {
    resetWorld();
  } else if (prevW > 0 && prevH > 0) {
    const sx = W / prevW;
    const sy = H / prevH;
    for (let i = 0; i < fish.length; i++) {
      fish[i].x *= sx;
      fish[i].y *= sy;
    }
    for (let i = 0; i < predators.length; i++) {
      const p = predators[i];
      p.x *= sx;
      p.y *= sy;
      for (let t = 0; t < PRED_TRAIL_LEN; t++) {
        p.trail[t * 2] = p.x;
        p.trail[t * 2 + 1] = p.y;
      }
    }
  }
}

function rebuildGrid() {
  grid.clear();
  for (let i = 0; i < fish.length; i++) {
    const f = fish[i];
    const gx = Math.floor(f.x / cellSize);
    const gy = Math.floor(f.y / cellSize);
    const key = (gx + 500) * 10000 + (gy + 500);
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(i);
  }
}

function stepSimulation(isWarmup = false, dtScale = 1) {
  simTime += 0.016 * dtScale;
  rebuildGrid();

  const sepDist = 17 * scale;
  const sepDist2 = sepDist * sepDist;
  const neighDist = 48 * scale;
  const neighDist2 = neighDist * neighDist;
  const effPanicR = panicRadius * Math.max(0.65, scale);
  const effPanicR2 = effPanicR * effPanicR;

  const baseMaxSpeed = 2.95 * scale;
  const minSpeed = 1.55 * scale;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const arenaRx = W * 0.41;
  const arenaRy = H * 0.41;

  // Expire pointer predator if idle
  if (pointerPred.active && performance.now() - pointerPred.lastMoveTime > 900) {
    pointerPred.active = false;
  }

  // Build active threat list (predators + optional pointer predator)
  const threats = predators.slice();
  if (pointerPred.active && !isWarmup) {
    threats.push(pointerPred);
  }

  // Update sardines
  for (let i = 0; i < fish.length; i++) {
    const a = fish[i];
    const gx = Math.floor(a.x / cellSize);
    const gy = Math.floor(a.y / cellSize);

    let sepX = 0, sepY = 0;
    let aliX = 0, aliY = 0;
    let cohX = 0, cohY = 0;
    let nCount = 0;

    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const bucket = grid.get((gx + ox + 500) * 10000 + (gy + oy + 500));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const j = bucket[k];
          if (i === j) continue;
          const b = fish[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > neighDist2 || d2 < 0.0001) continue;

          if (d2 < sepDist2) {
            const d = Math.sqrt(d2);
            const push = (sepDist - d) / sepDist;
            sepX -= (dx / d) * push;
            sepY -= (dy / d) * push;
          }
          aliX += b.vx;
          aliY += b.vy;
          cohX += b.x;
          cohY += b.y;
          nCount++;
        }
      }
    }

    let fx = sepX * 0.28;
    let fy = sepY * 0.28;

    if (nCount > 0) {
      aliX /= nCount;
      aliY /= nCount;
      cohX = cohX / nCount - a.x;
      cohY = cohY / nCount - a.y;

      fx += (aliX - a.vx) * 0.085;
      fy += (aliY - a.vy) * 0.085;
      fx += cohX * 0.0042 * schoolCohesion;
      fy += cohY * 0.0042 * schoolCohesion;
    }

    // Gentle oceanic schooling center-of-gravity keeps the bait ball lush & swirling
    const toCx = cx - a.x;
    const toCy = cy - a.y;
    const normDist = Math.hypot(toCx / arenaRx, toCy / arenaRy);
    if (normDist > 0.45) {
      const pull = (normDist - 0.45) * 0.0018 * (0.65 + 0.35 * schoolCohesion);
      fx += toCx * pull;
      fy += toCy * pull;
    }

    // Flash-expansion / fountain evasion around predators
    let maxThreat = 0;
    const aSpeed = Math.hypot(a.vx, a.vy) || 1;
    const aDirX = a.vx / aSpeed;
    const aDirY = a.vy / aSpeed;

    for (let t = 0; t < threats.length; t++) {
      const p = threats[t];
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < effPanicR2 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;

        // Wide fish vision cone (~270 degrees, small blind spot directly behind)
        const cosVision = -(nx * aDirX + ny * aDirY);
        if (cosVision > -0.78 || d < effPanicR * 0.45) {
          const urgency = 1 - d / effPanicR;
          if (urgency > maxThreat) maxThreat = urgency;

          // Fountain maneuver: burst radially away AND sweep tangentially around predator flank
          const pSp = Math.hypot(p.vx, p.vy) || 1;
          const pvx = p.vx / pSp;
          const pvy = p.vy / pSp;
          // Which side of predator's path is the fish on?
          const cross = pvx * dy - pvy * dx;
          const side = cross >= 0 ? 1 : -1;
          // Perpendicular flank vector curving back behind predator
          const flankX = -pvy * side - pvx * 0.45;
          const flankY = pvx * side - pvy * 0.45;
          const fl = Math.hypot(flankX, flankY) || 1;

          const burst = (0.48 + urgency * 0.95) * scale;
          fx += (nx * 0.62 + (flankX / fl) * 0.65) * burst;
          fy += (ny * 0.62 + (flankY / fl) * 0.65) * burst;
        }
      }
    }

    // Flash-expansion click shockwaves
    for (let p = 0; p < pulses.length; p++) {
      const pl = pulses[p];
      const dx = a.x - pl.x;
      const dy = a.y - pl.y;
      const d = Math.hypot(dx, dy) || 1;
      const band = Math.abs(d - pl.r);
      if (band < 42 * scale) {
        const strength = (1 - band / (42 * scale)) * pl.alpha * 1.45 * scale;
        fx += (dx / d) * strength;
        fy += (dy / d) * strength;
        if (pl.alpha > maxThreat) maxThreat = pl.alpha;
      }
    }

    a.panic = Math.max(maxThreat, a.panic * Math.pow(0.92, dtScale));

    // Apply acceleration and clamp velocity
    a.vx += fx * dtScale;
    a.vy += fy * dtScale;

    const maxSp = baseMaxSpeed * (1 + a.panic * 0.72);
    const sp = Math.hypot(a.vx, a.vy) || 0.001;
    if (sp > maxSp) {
      a.vx = (a.vx / sp) * maxSp;
      a.vy = (a.vy / sp) * maxSp;
    } else if (sp < minSpeed) {
      a.vx = (a.vx / sp) * minSpeed;
      a.vy = (a.vy / sp) * minSpeed;
    }

    a.x += a.vx * dtScale;
    a.y += a.vy * dtScale;

    // Soft viewport padding walls
    const pad = 16;
    if (a.x < pad) { a.x = pad; a.vx = Math.abs(a.vx) * 0.85; }
    else if (a.x > W - pad) { a.x = W - pad; a.vx = -Math.abs(a.vx) * 0.85; }
    if (a.y < pad) { a.y = pad; a.vy = Math.abs(a.vy) * 0.85; }
    else if (a.y > H - pad) { a.y = H - pad; a.vy = -Math.abs(a.vy) * 0.85; }

    a.shimmer += (0.16 + a.panic * 0.35) * dtScale;
  }

  // Update predators: seek densest nearby fish cluster and lunge through it
  const scanR = 230 * Math.max(0.7, scale);
  const scanR2 = scanR * scanR;

  for (let i = 0; i < predators.length; i++) {
    const p = predators[i];
    let targetX = 0, targetY = 0, weightSum = 0;
    let closeFish = 0;

    const pSp = Math.hypot(p.vx, p.vy) || 1;
    const pDirX = p.vx / pSp;
    const pDirY = p.vy / pSp;

    for (let j = 0; j < fish.length; j++) {
      const f = fish[j];
      const dx = f.x - p.x;
      const dy = f.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < scanR2 && d2 > 1) {
        const d = Math.sqrt(d2);
        const forward = (dx * pDirX + dy * pDirY) / d;
        // Prefer dense clusters ahead of the predator
        const w = (1 - d / scanR) * (forward > -0.2 ? 1.5 + forward : 0.35);
        targetX += f.x * w;
        targetY += f.y * w;
        weightSum += w;
        if (d < 85 * scale && forward > 0.35) closeFish++;
      }
    }

    let steerX = 0;
    let steerY = 0;

    if (weightSum > 0.1) {
      const tx = targetX / weightSum - p.x;
      const ty = targetY / weightSum - p.y;
      const tl = Math.hypot(tx, ty) || 1;
      steerX += (tx / tl) * 0.16 * scale;
      steerY += (ty / tl) * 0.16 * scale;
    } else {
      // Bank back toward center if fish are far away
      const tx = cx - p.x;
      const ty = cy - p.y;
      const tl = Math.hypot(tx, ty) || 1;
      steerX += (tx / tl) * 0.14 * scale;
      steerY += (ty / tl) * 0.14 * scale;
    }

    // Separate predators so they strike from complementary angles
    for (let j = 0; j < predators.length; j++) {
      if (i === j) continue;
      const other = predators[j];
      const dx = p.x - other.x;
      const dy = p.y - other.y;
      const d = Math.hypot(dx, dy) || 1;
      const minP = 110 * scale;
      if (d < minP) {
        const push = ((minP - d) / minP) * 0.22 * scale;
        steerX += (dx / d) * push;
        steerY += (dy / d) * push;
      }
    }

    // Lunge boost when locked onto a dense cluster directly ahead
    if (closeFish >= 6) {
      p.lunge = Math.min(1, p.lunge + 0.08 * dtScale);
    } else {
      p.lunge *= Math.pow(0.94, dtScale);
    }

    p.vx += steerX * dtScale;
    p.vy += steerY * dtScale;

    const cruiseSpeed = (3.15 + p.lunge * 1.65) * scale;
    const sp = Math.hypot(p.vx, p.vy) || 1;
    p.vx = (p.vx / sp) * cruiseSpeed;
    p.vy = (p.vy / sp) * cruiseSpeed;

    p.x += p.vx * dtScale;
    p.y += p.vy * dtScale;

    // Gentle boundary banking
    const pad = 28;
    if (p.x < pad) p.vx += 0.35 * scale * dtScale;
    else if (p.x > W - pad) p.vx -= 0.35 * scale * dtScale;
    if (p.y < pad) p.vy += 0.35 * scale * dtScale;
    else if (p.y > H - pad) p.vy -= 0.35 * scale * dtScale;

    p.heading = Math.atan2(p.vy, p.vx);
    p.tailPhase += (0.24 + p.lunge * 0.22) * dtScale;

    p.trailHead = (p.trailHead + 1) % PRED_TRAIL_LEN;
    p.trail[p.trailHead * 2] = p.x;
    p.trail[p.trailHead * 2 + 1] = p.y;
  }

  // Update click pulses
  for (let i = pulses.length - 1; i >= 0; i--) {
    pulses[i].r += 6.2 * scale * dtScale;
    pulses[i].alpha *= Math.pow(0.93, dtScale);
    if (pulses[i].alpha < 0.02) pulses.splice(i, 1);
  }

  // Drift marine snow motes
  if (!isWarmup) {
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx * dtScale;
      m.y += m.vy * dtScale;
      if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
      if (m.x < -10) m.x = W + 10;
      else if (m.x > W + 10) m.x = -10;
    }
  }
}

function draw() {
  // Deep oceanic radial lighting (sunlit epipelagic glow fading to abyssal navy)
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 16, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
  bg.addColorStop(0, '#0c2c4a');
  bg.addColorStop(0.45, '#071b30');
  bg.addColorStop(0.82, '#04101f');
  bg.addColorStop(1, '#020812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle sunlit water caustic shafts from top-center
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shaftGrad = ctx.createRadialGradient(W * 0.5, -H * 0.15, 10, W * 0.5, H * 0.35, Math.max(W, H) * 0.65);
  shaftGrad.addColorStop(0, 'rgba(34, 211, 238, 0.09)');
  shaftGrad.addColorStop(0.6, 'rgba(14, 165, 233, 0.03)');
  shaftGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Marine snow motes
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    ctx.fillStyle = `rgba(186, 230, 253, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Click flash-expansion pulse rings
  for (let i = 0; i < pulses.length; i++) {
    const pl = pulses[i];
    ctx.strokeStyle = `rgba(103, 232, 249, ${(pl.alpha * 0.55).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 2.2 * scale);
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Pass 1: Predator wake trails
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < predators.length; i++) {
    const p = predators[i];
    for (let k = 1; k < PRED_TRAIL_LEN; k++) {
      const i0 = ((p.trailHead + k) % PRED_TRAIL_LEN) * 2;
      const i1 = ((p.trailHead + k + 1) % PRED_TRAIL_LEN) * 2;
      const t = k / PRED_TRAIL_LEN;
      ctx.strokeStyle = `rgba(251, 113, 133, ${(t * t * 0.24).toFixed(3)})`;
      ctx.lineWidth = (1.2 + t * 4.5) * scale;
      ctx.beginPath();
      ctx.moveTo(p.trail[i0], p.trail[i0 + 1]);
      ctx.lineTo(p.trail[i1], p.trail[i1 + 1]);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pass 2: Silvery-cyan sardines with velocity & panic shimmer
  for (let i = 0; i < fish.length; i++) {
    const f = fish[i];
    const ang = Math.atan2(f.vy, f.vx);
    const len = 8.4 * f.size;
    const wid = 2.4 * f.size;

    // Specular flash when turning fast or evading a predator
    const glint = Math.max(0, Math.sin(f.shimmer)) * 0.35 + f.panic * 0.65;
    const r = Math.round(92 + glint * 148);
    const g = Math.round(212 + glint * 40);
    const b = Math.round(238 + glint * 17);

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(ang);

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.78 + f.panic * 0.22).toFixed(2)})`;
    ctx.beginPath();
    // Sleek tapered fusiform sardine silhouette
    ctx.moveTo(len * 0.62, 0);
    ctx.quadraticCurveTo(len * 0.1, -wid, -len * 0.55, -wid * 0.22);
    ctx.lineTo(-len * 0.85, -wid * 0.65);
    ctx.lineTo(-len * 0.66, 0);
    ctx.lineTo(-len * 0.85, wid * 0.65);
    ctx.lineTo(-len * 0.55, wid * 0.22);
    ctx.quadraticCurveTo(len * 0.1, wid, len * 0.62, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle bright dorsal specular line on panicked fish
    if (f.panic > 0.25) {
      ctx.fillStyle = `rgba(240, 249, 255, ${(f.panic * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(len * 0.12, 0, len * 0.28, wid * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Pass 3: Sleek dark-crimson / amber-lit predators (tuna/sharks)
  for (let i = 0; i < predators.length; i++) {
    const p = predators[i];
    const pLen = 27 * scale;
    const pWid = 6.2 * scale;
    const wag = Math.sin(p.tailPhase) * 3.8 * scale;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.heading);

    // Subtle crimson-amber predatory aura glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, pLen * 1.1);
    glow.addColorStop(0, `rgba(249, 115, 22, ${(0.18 + p.lunge * 0.16).toFixed(2)})`);
    glow.addColorStop(0.55, 'rgba(225, 29, 72, 0.08)');
    glow.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, pLen * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Swept pectoral fins
    ctx.fillStyle = '#3b1020';
    ctx.beginPath();
    ctx.moveTo(pLen * 0.14, -pWid * 0.55);
    ctx.lineTo(-pLen * 0.22, -pWid * 2.05);
    ctx.lineTo(-pLen * 0.16, -pWid * 0.45);
    ctx.closePath();
    ctx.moveTo(pLen * 0.14, pWid * 0.55);
    ctx.lineTo(-pLen * 0.22, pWid * 2.05);
    ctx.lineTo(-pLen * 0.16, pWid * 0.45);
    ctx.closePath();
    ctx.fill();

    // Hydrodynamic predator body
    const bodyGrad = ctx.createLinearGradient(pLen * 0.6, 0, -pLen * 0.9, 0);
    bodyGrad.addColorStop(0, '#fb923c');
    bodyGrad.addColorStop(0.28, '#e11d48');
    bodyGrad.addColorStop(0.75, '#4c0f24');
    bodyGrad.addColorStop(1, '#260814');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(pLen * 0.62, 0);
    ctx.quadraticCurveTo(pLen * 0.18, -pWid, -pLen * 0.48, -pWid * 0.26);
    ctx.quadraticCurveTo(-pLen * 0.72, wag * 0.45, -pLen * 0.98, -pWid * 0.88 + wag);
    ctx.lineTo(-pLen * 0.78, wag * 0.75);
    ctx.lineTo(-pLen * 0.98, pWid * 0.88 + wag);
    ctx.quadraticCurveTo(-pLen * 0.72, wag * 0.45, -pLen * 0.48, pWid * 0.26);
    ctx.quadraticCurveTo(pLen * 0.18, pWid, pLen * 0.62, 0);
    ctx.closePath();
    ctx.fill();

    // Rim highlight along dorsal spine
    ctx.strokeStyle = `rgba(253, 186, 116, ${(0.55 + p.lunge * 0.35).toFixed(2)})`;
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.beginPath();
    ctx.moveTo(pLen * 0.52, 0);
    ctx.lineTo(-pLen * 0.35, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Subtle indicator when pointer acts as an active predator
  if (pointerPred.active) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pointerPred.x, pointerPred.y, 12 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// Pointer interaction: move/drag to slice through bait ball; click for flash-expansion pulse
canvas.addEventListener('pointermove', (e) => {
  const now = performance.now();
  const dx = e.clientX - pointerPred.x;
  const dy = e.clientY - pointerPred.y;
  if (pointerPred.active) {
    pointerPred.vx = pointerPred.vx * 0.6 + dx * 0.4;
    pointerPred.vy = pointerPred.vy * 0.6 + dy * 0.4;
  } else {
    pointerPred.vx = dx;
    pointerPred.vy = dy;
  }
  pointerPred.x = e.clientX;
  pointerPred.y = e.clientY;
  pointerPred.active = true;
  pointerPred.lastMoveTime = now;
});

canvas.addEventListener('pointerdown', (e) => {
  pointerPred.x = e.clientX;
  pointerPred.y = e.clientY;
  pointerPred.active = true;
  pointerPred.lastMoveTime = performance.now();
  pulses.push({ x: e.clientX, y: e.clientY, r: 8 * scale, alpha: 1.0 });
});

canvas.addEventListener('pointerleave', () => {
  pointerPred.active = false;
});

// Controls
document.getElementById('sl-predators').addEventListener('input', (e) => {
  predatorCount = Number(e.target.value);
  document.getElementById('val-predators').textContent = predatorCount;
  syncPredatorCount();
});

document.getElementById('sl-cohesion').addEventListener('input', (e) => {
  schoolCohesion = Number(e.target.value);
  document.getElementById('val-cohesion').textContent = `${schoolCohesion.toFixed(1)}×`;
});

document.getElementById('sl-panic').addEventListener('input', (e) => {
  panicRadius = Number(e.target.value);
  document.getElementById('val-panic').textContent = `${panicRadius} px`;
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const tickFrame = createFrameClock();
function loop(now) {
  const dtScale = tickFrame(now);
  if (!shell.isPaused()) stepSimulation(false, dtScale);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
