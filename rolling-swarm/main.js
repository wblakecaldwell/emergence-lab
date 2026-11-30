import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

// Viewport & camera state
let W = 0;
let H = 0;
let dpr = 1;
let viewScale = 1.4;
let groundScreenY = 0;
let soloScreenY = 0;

// Simulation parameters
const BASE_SPEED = 1.28; // World units per step for a single larva (1.0x)
const GRAVITY = 0.26;
const LARVA_R = 5.2;
const MAX_LARVAE = 240;

let targetCount = 95;
let speedMult = 1.0;
let mode = 'mound'; // 'mound' | 'column'
let showSolo = true;

// World state
let larvae = [];
let camX = 0;
let simTime = 0;
let prevComX = 0;
let swarmSpeedEma = BASE_SPEED * 1.72;
let avgLayersEma = 4.0;
let metaTimer = 0;

// Solo comparison larva
let solo = {
  x: 0,
  phase: 0,
  trail: [],
  laps: 0,
};

// Ambient forest-floor dust motes & drop ripples
let motes = [];
let ripples = [];

// Pointer interaction state
let pointerDown = false;
let pointerX = 0;
let pointerY = 0;
let dragDropCooldown = 0;

// Mode-dependent tuning (strictly local parameters)
function getModeParams() {
  if (mode === 'column') {
    return {
      rx: 13.8,
      ry: 8.6,
      cohesion: 0.032,
      climbBoost: 0.34,
      pioneerSpeed: 0.66,
      slip: 0.62,
      maxHeightSoft: 30,
      initWidth: 250,
      initLayers: 2.5,
      targetHalfSpan: 125,
    };
  }
  return {
    rx: 11.2,
    ry: 9.2,
    cohesion: 0.055,
    climbBoost: 0.56,
    pioneerSpeed: 0.48,
    slip: 0.68,
    maxHeightSoft: 58,
    initWidth: 165,
    initLayers: 4.1,
    targetHalfSpan: 82,
  };
}

function makeLarva(x, y, vx) {
  return {
    x,
    y: Math.max(LARVA_R, y),
    vx,
    vy: 0,
    ang: 0,
    phase: Math.random() * Math.PI * 2,
    speedNorm: 1.0, // Smoothed vx / vSelf for coloring
    loadAbove: 0,
    supportWeight: 0,
    layerEst: 0,
    hueShift: (Math.random() - 0.5) * 10,
    sizeJitter: 0.94 + Math.random() * 0.12,
  };
}

function initMotes() {
  motes = [];
  for (let i = 0; i < 42; i++) {
    motes.push({
      x: Math.random() * 1600,
      y: Math.random(),
      r: 0.8 + Math.random() * 1.8,
      alpha: 0.06 + Math.random() * 0.16,
      depth: 0.2 + Math.random() * 0.45,
      drift: (Math.random() - 0.5) * 0.15,
    });
  }
}

function computeComX() {
  if (larvae.length === 0) return camX;
  let sx = 0;
  for (let i = 0; i < larvae.length; i++) sx += larvae[i].x;
  return sx / larvae.length;
}

function computeLayerMetric() {
  if (larvae.length === 0) return 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;
  let sumY = 0;
  for (let i = 0; i < larvae.length; i++) {
    const l = larvae[i];
    if (l.x < minX) minX = l.x;
    if (l.x > maxX) maxX = l.x;
    if (l.y > maxY) maxY = l.y;
    sumY += l.y;
  }
  const meanLayer = (sumY / larvae.length) / (LARVA_R * 1.75) + 0.5;
  const peakLayers = (maxY + LARVA_R) / (LARVA_R * 1.85);
  return Math.max(1.0, meanLayer * 0.55 + peakLayers * 0.45);
}

function stepPhysics() {
  const n = larvae.length;
  if (n === 0) return;

  const mp = getModeParams();
  const vSelf = BASE_SPEED * speedMult;
  simTime += 1;

  // Sort bottom-to-top so velocity stacking propagates cleanly upward in one pass
  larvae.sort((a, b) => a.y - b.y);

  // Compute swarm horizontal span for tail-cohesion context
  let comX = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = larvae[i].x;
    comX += x;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  comX /= n;

  const rx = mp.rx;
  const ry = mp.ry;
  const invRx = 1 / rx;
  const invRy = 1 / ry;

  // Reset per-step local accumulators
  for (let i = 0; i < n; i++) {
    const l = larvae[i];
    l.loadAbove = 0;
    l.supportWeight = 0;
    l._supVx = 0;
    l._fx = 0;
    l._fy = 0;
    l._ahead = 0;
    l._behind = 0;
    l._nearX = 0;
    l._nearW = 0;
  }

  // Pairwise local interactions: soft elliptical separation, support contact, local cohesion
  for (let i = 0; i < n; i++) {
    const a = larvae[i];
    for (let j = i + 1; j < n; j++) {
      const b = larvae[j];
      const dx = b.x - a.x;
      if (dx > 34 || dx < -34) continue;
      const dy = b.y - a.y; // Since sorted by y, dy >= 0
      if (dy > 28) break; // Sorted by y: no further j can be vertically close

      // Elliptical soft separation
      const ex = dx * invRx;
      const ey = dy * invRy;
      const e2 = ex * ex + ey * ey;

      if (e2 < 1.0 && e2 > 1e-6) {
        const e = Math.sqrt(e2);
        const overlap = 1.0 - e;
        const push = overlap * 0.42;
        const nx = (ex / e) * invRx * rx * 0.85;
        const ny = (ey / e) * invRy * ry * 0.95;
        const invLen = 1 / (Math.hypot(nx, ny) || 1);
        const px = nx * invLen * push;
        const py = ny * invLen * push;
        a._fx -= px;
        a._fy -= py;
        b._fx += px;
        b._fy += py;
      }

      // Support relation: a is below b (since b.y >= a.y)
      const adx = Math.abs(dx);
      if (dy > 1.8 && dy < ry * 1.48 && adx < rx * 1.45) {
        const wx = 1.0 - adx / (rx * 1.45);
        const wy = 1.0 - Math.abs(dy - ry * 0.88) / (ry * 0.95);
        const w = Math.max(0.05, wx * Math.max(0.1, wy));
        b.supportWeight += w;
        b._supVx += a.vx * w;
        a.loadAbove += w;
      }

      // Neighbor ahead/behind counts (for rear climb-up)
      if (adx < rx * 1.9 && dy < ry * 1.35) {
        if (dx > 1.5) {
          a._ahead += 1;
          b._behind += 1;
        } else if (dx < -1.5) {
          a._behind += 1;
          b._ahead += 1;
        }
      }

      // Gentle local mucus / thigmotaxis cohesion
      if (e2 > 1.02 && e2 < 8.5) {
        const pull = mp.cohesion * (1.0 - Math.sqrt(e2) / 3.0);
        if (pull > 0) {
          a._fx += dx * pull * 0.11;
          b._fx -= dx * pull * 0.11;
          a._fy += dy * pull * 0.04;
          b._fy -= dy * pull * 0.04;
        }
      }
    }
  }

  // Scale target span mildly with swarm size so larger swarms stay dome-shaped and gain height
  const sizeSpanFactor = Math.sqrt(n / 95);
  const halfSpan = mp.targetHalfSpan * sizeSpanFactor;

  // Integrate each larva bottom-to-top using the local velocity-stacking rule
  for (let i = 0; i < n; i++) {
    const a = larvae[i];
    const onGround = a.y <= LARVA_R + 1.2;
    const relX = a.x - comX;

    let targetVx = a.vx;

    if (onGround) {
      // Ground tread: crawls at vSelf, slowed slightly under load or when pioneering bare ground ahead
      const loadDrag = Math.max(0.66, 1.0 - Math.min(a.loadAbove, 4.0) * 0.08);
      targetVx = vSelf * loadDrag;

      if (a._ahead === 0 && relX > halfSpan * 0.45) {
        // Leading pioneers hesitate on bare soil so the rolling pile climbs over them
        targetVx = vSelf * mp.pioneerSpeed;
      }

      // Rear-slope climb-up: unburdened larvae at the back board the moving conveyor before the tail passes
      if (a.loadAbove < 0.65 && a._ahead > 0 && (a._behind <= 1 || relX < -halfSpan * 0.30)) {
        a._fy += mp.climbBoost * 1.35;
        targetVx = vSelf * 1.35;
      }

      // Prevent tail detachment: any larva slipping past the trailing edge curls up onto the back slope
      if (relX < -halfSpan * 0.88) {
        const lag = Math.min(2.2, (-halfSpan * 0.88 - relX) / 22);
        targetVx = vSelf * (1.65 + lag * 0.65);
        a._fy += mp.climbBoost * (1.2 + lag * 0.5);
      }

      a.vx += (targetVx - a.vx) * 0.28 + a._fx * 0.22;
      a.vy += a._fy * 0.68 - GRAVITY * 0.24;
    } else if (a.supportWeight > 0.05) {
      // Velocity stacking: inherit the horizontal speed of supporting larvae below + own vSelf!
      const vBelow = a._supVx / a.supportWeight;
      targetVx = Math.min(vSelf * 3.6, vBelow * mp.slip + vSelf);

      // Rear-slope climbers keep ascending onto the upper layers until near the crest
      if (relX < -halfSpan * 0.12 && a.loadAbove < 0.45 && a.y < mp.maxHeightSoft * 0.88) {
        a._fy += mp.climbBoost * 0.72;
      }

      // Gentle height cap for column preset
      if (a.y > mp.maxHeightSoft) {
        a._fy -= (a.y - mp.maxHeightSoft) * 0.06;
      }

      a.vx += (targetVx - a.vx) * 0.24 + a._fx * 0.20;
      // Normal force from supporting larvae below holds up the stack
      const supportLift = Math.min(1.0, a.supportWeight * 0.98);
      a.vy += a._fy * 0.70 - GRAVITY * (1.0 - supportLift * 0.96);
      a.vy *= 0.80;
    } else {
      // Airborne (front overhang drop or freshly dropped by user)
      // Curl cleanly downward at the leading nose instead of launching far ahead
      const frontBrake = relX > halfSpan * 0.65 ? 0.90 : 0.965;
      a.vx = a.vx * frontBrake + a._fx * 0.18;
      a.vy += a._fy * 0.42 - GRAVITY * 1.25;
    }

    // Clamp velocities for stability
    a.vx = Math.max(-vSelf * 0.3, Math.min(vSelf * 4.0, a.vx));
    a.vy = Math.max(-6.5, Math.min(4.2, a.vy));

    // Advance position
    a.x += a.vx;
    a.y += a.vy;

    // Ground collision
    if (a.y < LARVA_R) {
      a.y = LARVA_R;
      if (a.vy < 0) a.vy *= -0.05;
    }

    // Soft front-of-pack cohesion: prevent a single freak fast larva from escaping miles ahead
    if (a.x > maxX + 18 && onGround) {
      a.vx *= 0.85;
    }

    // Visual pitch angle follows velocity & slope smoothly
    const targetAng = onGround
      ? Math.max(-0.32, Math.min(0.18, -a.vy * 0.18))
      : Math.max(-0.58, Math.min(0.62, -Math.atan2(a.vy, Math.max(0.7, a.vx)) * 0.68));
    a.ang += (targetAng - a.ang) * 0.22;

    // Peristaltic crawl phase advances at individual crawl effort vSelf
    a.phase += 0.16 * speedMult;

    // Smoothed speed ratio for color encoding
    const instRatio = a.vx / Math.max(0.05, vSelf);
    a.speedNorm += (instRatio - a.speedNorm) * 0.12;
  }

  // Track swarm center of mass & emergent speed ratio
  const newComX = computeComX();
  const instSwarmSpeed = newComX - prevComX;
  prevComX = newComX;
  if (instSwarmSpeed > 0 && instSwarmSpeed < vSelf * 4.5) {
    swarmSpeedEma += (instSwarmSpeed - swarmSpeedEma) * 0.04;
  }

  const instLayers = computeLayerMetric();
  avgLayersEma += (instLayers - avgLayersEma) * 0.04;

  // Smooth camera tracking of swarm COM
  camX += (newComX - camX) * 0.10;

  // Step Solo Larva at the EXACT individual speed vSelf
  solo.x += vSelf;
  solo.phase += 0.16 * speedMult;

  // Wrap solo larva smoothly when the swarm laps it off the left edge
  const halfViewWorld = (W * 0.5) / Math.max(0.5, viewScale);
  const leftBound = camX - halfViewWorld - 28;
  const rightBound = camX + halfViewWorld + 28;
  if (solo.x < leftBound) {
    solo.x = rightBound - 8;
    solo.laps += 1;
    solo.trail.length = 0;
  } else if (solo.x > rightBound + 40) {
    solo.x = camX + halfViewWorld * 0.35;
    solo.trail.length = 0;
  }

  if (simTime % 2 === 0) {
    solo.trail.push(solo.x);
    if (solo.trail.length > 34) solo.trail.shift();
  }

  // Update drop ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    ripples[i].age += 1;
    if (ripples[i].age > ripples[i].maxAge) ripples.splice(i, 1);
  }
}

function updateMeta(force = false) {
  metaTimer += 1;
  if (!force && metaTimer < 12) return;
  metaTimer = 0;
  const vSelf = BASE_SPEED * speedMult;
  const ratio = Math.max(1.0, swarmSpeedEma / Math.max(0.05, vSelf));
  shell.setMeta(
    `Swarm ${ratio.toFixed(2)}× solo speed · ${larvae.length} larvae · ${avgLayersEma.toFixed(1)} layers`
  );
}

function resetWorld() {
  larvae = [];
  ripples = [];
  const mp = getModeParams();
  const vSelf = BASE_SPEED * speedMult;
  const cols = Math.max(8, Math.round(targetCount / mp.initLayers));

  for (let i = 0; i < targetCount; i++) {
    const layer = Math.floor(i / cols);
    const col = i % cols;
    const t = cols > 1 ? col / (cols - 1) : 0.5;
    // Slight dome taper for upper layers
    const taper = Math.max(0.35, 1.0 - layer * 0.14);
    const x = (t - 0.5) * mp.initWidth * taper + (Math.random() - 0.5) * 10;
    const y = LARVA_R + layer * (mp.ry * 0.92) + Math.random() * 2.5;
    const initVx = vSelf * (0.85 + layer * 0.72);
    larvae.push(makeLarva(x, y, initVx));
  }

  camX = computeComX();
  prevComX = camX;
  swarmSpeedEma = vSelf * (mode === 'column' ? 1.48 : 1.74);
  avgLayersEma = mp.initLayers;
  simTime = 0;

  // Pre-warm so frame 1 is already in a lush, stable rolling treadmill state
  for (let k = 0; k < 200; k++) {
    stepPhysics();
  }

  // Snap camera and position solo racer prominently under the swarm on frame 1
  camX = computeComX();
  prevComX = camX;
  const halfViewWorld = (W * 0.5) / Math.max(0.5, viewScale);
  solo.x = camX + Math.min(55, halfViewWorld * 0.28);
  solo.laps = 0;
  solo.trail = [];
  for (let k = 18; k >= 0; k--) {
    solo.trail.push(solo.x - k * vSelf * 2);
  }

  updateMeta(true);
}

function dropCluster(screenX, screenY, count = 6) {
  const worldX = camX + (screenX - W * 0.5) / viewScale;
  const worldY = Math.max(LARVA_R * 2.5, (groundScreenY - screenY) / viewScale);
  const vSelf = BASE_SPEED * speedMult;

  for (let i = 0; i < count; i++) {
    if (larvae.length >= MAX_LARVAE) {
      // Recycle oldest ground-level larva from the back if at cap
      let idx = 0;
      for (let j = 1; j < larvae.length; j++) {
        if (larvae[j].x < larvae[idx].x) idx = j;
      }
      larvae.splice(idx, 1);
    }
    const ox = (Math.random() - 0.5) * 26;
    const oy = (Math.random() - 0.5) * 16;
    const l = makeLarva(worldX + ox, worldY + oy, vSelf * (1.2 + Math.random() * 0.6));
    l.vy = -0.5 - Math.random() * 1.0;
    larvae.push(l);
  }

  ripples.push({
    x: worldX,
    y: worldY,
    age: 0,
    maxAge: 28,
  });
  updateMeta(true);
}

// Color interpolation helper for larva speed encoding
function larvaColor(speedNorm, hueShift) {
  // 0.6x (ground tread) -> cool mossy lime (#84cc16)
  // 1.5x (mid stack)    -> luminous chartreuse (#bef264 / #d9f99d)
  // 2.6x+ (fast crest)  -> incandescent lime-gold / warm amber (#fde047 -> #fbbf24)
  const t = Math.max(0, Math.min(1, (speedNorm - 0.65) / 2.05));
  let h, s, l;
  if (t < 0.55) {
    const u = t / 0.55;
    h = 92 - u * 16 + hueShift * 0.4; // 92 (moss lime) -> 76 (bright chartreuse)
    s = 72 + u * 20;
    l = 52 + u * 23;
  } else {
    const u = (t - 0.55) / 0.45;
    h = 76 - u * 34 + hueShift * 0.3; // 76 (chartreuse) -> 42 (warm amber-gold)
    s = 92 + u * 6;
    l = 75 - u * 12;
  }
  return {
    body: `hsl(${h.toFixed(1)}, ${s.toFixed(0)}%, ${l.toFixed(0)}%)`,
    glow: `hsla(${h.toFixed(1)}, ${Math.min(100, s + 6).toFixed(0)}%, ${Math.min(88, l + 10).toFixed(0)}%, ${(0.18 + t * 0.28).toFixed(2)})`,
    core: `hsla(${(h - 6).toFixed(1)}, 96%, ${Math.min(92, l + 15).toFixed(0)}%, 0.72)`,
    t,
  };
}

// Deterministic pseudo-random hash for procedural scrolling pebbles & moss
function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function drawLarvaShape(sx, sy, scale, ang, phase, col, isSolo = false) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ang);

  const r = LARVA_R * scale;
  const len = r * 3.55;
  const halfLen = len * 0.5;

  // Soft outer bioluminescent aura
  if (isSolo || col.t > 0.32) {
    ctx.fillStyle = isSolo ? 'rgba(92, 225, 230, 0.22)' : col.glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, halfLen * 1.28, r * 1.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Segmented translucent body (5 overlapping organic segments with subtle peristaltic wave)
  const segs = 5;
  for (let s = 0; s < segs; s++) {
    const u = s / (segs - 1); // 0 = tail, 1 = head
    const segX = -halfLen * 0.78 + u * len * 0.78;
    const wave = Math.sin(phase - u * 4.2) * r * 0.14;
    const taper = 0.72 + Math.sin(u * Math.PI) * 0.34;
    const segRx = r * 0.88 * taper;
    const segRy = r * 0.84 * taper;

    ctx.fillStyle = isSolo ? (u > 0.75 ? '#a5f3fc' : '#5ce1e6') : col.body;
    ctx.beginPath();
    ctx.ellipse(segX, wave, segRx, segRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle segment highlight ridge
    ctx.fillStyle = isSolo ? 'rgba(255, 255, 255, 0.32)' : col.core;
    ctx.beginPath();
    ctx.ellipse(segX + segRx * 0.08, wave - segRy * 0.28, segRx * 0.48, segRy * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny dark chitinous head capsule (signature trait of fungus gnat larvae!)
  const headX = halfLen * 0.88;
  const headY = Math.sin(phase - 4.2) * r * 0.12;
  ctx.fillStyle = isSolo ? '#fb7185' : '#181c14';
  ctx.beginPath();
  ctx.arc(headX, headY, r * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Tiny glint on head
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(headX + r * 0.1, headY - r * 0.12, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBackground() {
  // Deep forest-floor twilight backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#090c13');
  bgGrad.addColorStop(0.62, '#0d1316');
  bgGrad.addColorStop(0.69, '#121a16');
  bgGrad.addColorStop(1, '#090d0c');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient moss glow behind the rolling swarm
  const glowR = Math.max(150, Math.min(360, W * 0.36));
  const rad = ctx.createRadialGradient(
    W * 0.5,
    groundScreenY - 26 * viewScale,
    8,
    W * 0.5,
    groundScreenY - 12 * viewScale,
    glowR
  );
  rad.addColorStop(0, 'rgba(163, 230, 53, 0.11)');
  rad.addColorStop(0.55, 'rgba(132, 204, 22, 0.04)');
  rad.addColorStop(1, 'rgba(163, 230, 53, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, groundScreenY + 40);

  // Parallax drifting forest spores
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    const span = W + 80;
    const sx = (((m.x - camX * m.depth * viewScale) % span) + span) % span - 40;
    const sy = m.y * (groundScreenY - 18) + Math.sin(simTime * 0.02 + i) * 5;
    ctx.fillStyle = `rgba(217, 249, 157, ${m.alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  // Forest soil fill below ground line
  const soilGrad = ctx.createLinearGradient(0, groundScreenY, 0, H);
  soilGrad.addColorStop(0, '#131b17');
  soilGrad.addColorStop(0.35, '#0e1412');
  soilGrad.addColorStop(1, '#090c0e');
  ctx.fillStyle = soilGrad;
  ctx.fillRect(0, groundScreenY, W, H - groundScreenY);

  // Subtle scrolling soil pebbles & moss tufts in world coordinates
  const halfWorld = (W * 0.5) / viewScale + 40;
  const startCell = Math.floor((camX - halfWorld) / 28);
  const endCell = Math.ceil((camX + halfWorld) / 28);

  for (let c = startCell; c <= endCell; c++) {
    const h1 = hash1(c);
    const h2 = hash1(c * 3.17 + 7);
    const h3 = hash1(c * 7.91 + 19);
    const wx = c * 28 + h1 * 20;
    const sx = W * 0.5 + (wx - camX) * viewScale;

    // Tiny moss tuft along the surface
    if (h2 > 0.42) {
      const tuftW = (3.5 + h3 * 5.5) * viewScale;
      const tuftH = (1.8 + h1 * 2.4) * viewScale;
      ctx.fillStyle = h3 > 0.72
        ? 'rgba(132, 204, 22, 0.24)'
        : 'rgba(74, 124, 62, 0.26)';
      ctx.beginPath();
      ctx.ellipse(sx, groundScreenY + 0.5, tuftW, tuftH, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Subtle subsurface pebble
    if (h3 > 0.35) {
      const py = groundScreenY + (6 + h2 * 18) * viewScale;
      if (py < soloScreenY - 16) {
        const pr = (1.6 + h1 * 2.8) * viewScale;
        ctx.fillStyle = 'rgba(148, 163, 152, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, py, pr * 1.35, pr * 0.75, h2 * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Crisp forest-floor ground line
  ctx.strokeStyle = 'rgba(163, 230, 53, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, groundScreenY);
  ctx.lineTo(W, groundScreenY);
  ctx.stroke();

  // Distance tick marks scrolling past to make speed viscerally clear
  const minorStep = 25;
  const startTick = Math.floor((camX - halfWorld) / minorStep) * minorStep;
  const endTick = Math.ceil((camX + halfWorld) / minorStep) * minorStep;
  const fontSize = Math.max(9, Math.min(11, Math.round(9.5 * Math.min(1.15, viewScale))));

  ctx.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  for (let wx = startTick; wx <= endTick; wx += minorStep) {
    const sx = W * 0.5 + (wx - camX) * viewScale;
    const isMajor = ((wx % 100) + 100) % 100 === 0;
    const tickH = isMajor ? 8 : 4;

    ctx.strokeStyle = isMajor
      ? 'rgba(217, 249, 157, 0.34)'
      : 'rgba(217, 249, 157, 0.14)';
    ctx.lineWidth = isMajor ? 1.25 : 1;
    ctx.beginPath();
    ctx.moveTo(sx, groundScreenY + 1);
    ctx.lineTo(sx, groundScreenY + 1 + tickH);
    ctx.stroke();

    if (isMajor && wx >= 0) {
      const distCm = Math.round(wx / 10);
      ctx.fillStyle = 'rgba(214, 228, 206, 0.34)';
      ctx.fillText(`${distCm}cm`, sx, groundScreenY + 11);
    }
  }

  // Soft glowing contact shadow directly underneath the swarm
  if (larvae.length > 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < larvae.length; i++) {
      if (larvae[i].x < minX) minX = larvae[i].x;
      if (larvae[i].x > maxX) maxX = larvae[i].x;
    }
    const leftS = W * 0.5 + (minX - camX) * viewScale;
    const rightS = W * 0.5 + (maxX - camX) * viewScale;
    const midS = (leftS + rightS) * 0.5;
    const halfW = Math.max(30, (rightS - leftS) * 0.55);
    const shGrad = ctx.createRadialGradient(midS, groundScreenY, 4, midS, groundScreenY, halfW);
    shGrad.addColorStop(0, 'rgba(163, 230, 53, 0.24)');
    shGrad.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = shGrad;
    ctx.fillRect(midS - halfW, groundScreenY - 3, halfW * 2, 10);
  }
}

function drawSoloTrack() {
  if (!showSolo) return;

  // Subtle dashed comparison lane
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 225, 230, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(0, soloScreenY);
  ctx.lineTo(W, soloScreenY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Scrolling reference ticks on the solo lane
  const halfWorld = (W * 0.5) / viewScale + 30;
  const startTick = Math.floor((camX - halfWorld) / 50) * 50;
  const endTick = Math.ceil((camX + halfWorld) / 50) * 50;
  ctx.strokeStyle = 'rgba(92, 225, 230, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let wx = startTick; wx <= endTick; wx += 50) {
    const sx = W * 0.5 + (wx - camX) * viewScale;
    ctx.moveTo(sx, soloScreenY - 2);
    ctx.lineTo(sx, soloScreenY + 3);
  }
  ctx.stroke();

  // Glowing cyan trail behind the solo larva
  const soloSx = W * 0.5 + (solo.x - camX) * viewScale;
  const soloSy = soloScreenY - LARVA_R * viewScale * 0.95;

  if (solo.trail.length > 1) {
    for (let i = 1; i < solo.trail.length; i++) {
      const x0 = W * 0.5 + (solo.trail[i - 1] - camX) * viewScale;
      const x1 = W * 0.5 + (solo.trail[i] - camX) * viewScale;
      if (Math.abs(x1 - x0) > W * 0.4) continue;
      const alpha = (i / solo.trail.length) * 0.42;
      ctx.strokeStyle = `rgba(92, 225, 230, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 2.2 * viewScale * (i / solo.trail.length));
      ctx.beginPath();
      ctx.moveTo(x0, soloSy);
      ctx.lineTo(x1, soloSy);
      ctx.stroke();
    }
  }

  // Draw the solo larva itself
  drawLarvaShape(soloSx, soloSy, viewScale * 1.05, 0, solo.phase, { t: 0.5 }, true);

  // Crisp "SOLO 1.0×" label anchored cleanly beneath the solo larva
  const labelFont = Math.max(9, Math.min(11, Math.round(9.5 * Math.min(1.15, viewScale))));
  ctx.font = `600 ${labelFont}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const clampedLabelX = Math.max(44, Math.min(W - 44, soloSx));
  ctx.fillStyle = 'rgba(165, 243, 252, 0.84)';
  ctx.fillText('SOLO 1.0×', clampedLabelX, soloScreenY + 7);

  ctx.restore();
}

function drawSwarm() {
  // Subtle forward motion streaks behind the fastest crest larvae
  for (let i = 0; i < larvae.length; i++) {
    const l = larvae[i];
    if (l.speedNorm < 1.85) continue;
    const sx = W * 0.5 + (l.x - camX) * viewScale;
    const sy = groundScreenY - l.y * viewScale;
    const streakLen = Math.min(28, (l.speedNorm - 1.55) * 14) * viewScale;
    const alpha = Math.min(0.28, (l.speedNorm - 1.75) * 0.16);
    const grad = ctx.createLinearGradient(sx, sy, sx - streakLen, sy);
    grad.addColorStop(0, `rgba(253, 224, 71, ${alpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1.5, 2.6 * viewScale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 4 * viewScale, sy);
    ctx.lineTo(sx - streakLen, sy);
    ctx.stroke();
  }

  // Draw larvae bottom-to-top (larvae array is already sorted by y ascending)
  for (let i = 0; i < larvae.length; i++) {
    const l = larvae[i];
    const sx = W * 0.5 + (l.x - camX) * viewScale;
    const sy = groundScreenY - l.y * viewScale;
    if (sx < -60 || sx > W + 60) continue;
    const col = larvaColor(l.speedNorm, l.hueShift);
    drawLarvaShape(sx, sy, viewScale * l.sizeJitter, l.ang, l.phase, col, false);
  }

  // Draw drop ripples
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    const p = rp.age / rp.maxAge;
    const sx = W * 0.5 + (rp.x - camX) * viewScale;
    const sy = groundScreenY - rp.y * viewScale;
    const rad = (8 + p * 34) * viewScale;
    ctx.strokeStyle = `rgba(190, 242, 100, ${((1 - p) * 0.5).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function draw() {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackground();
  drawGround();
  drawSoloTrack();
  drawSwarm();
  ctx.restore();
}

function resize() {
  const dim = fitCanvas(canvas, 2);
  W = dim.width;
  H = dim.height;
  dpr = dim.dpr;

  // Responsive world-to-screen scale so both desktop and 480x300 capture frame the swarm cleanly
  viewScale = Math.max(0.95, Math.min(2.15, Math.min(W / 435, H / 265)));
  groundScreenY = Math.round(H * 0.68);
  soloScreenY = Math.round(Math.min(H - 26, groundScreenY + Math.max(38, H * 0.165)));

  if (motes.length === 0) initMotes();
  if (larvae.length === 0) resetWorld();
}

// Pointer interaction: click or drag above the ground to drop larvae onto the rolling pile
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  pointerDown = true;
  pointerX = e.clientX;
  pointerY = e.clientY;
  if (pointerY < groundScreenY - 6) {
    dropCluster(pointerX, pointerY, 7);
    dragDropCooldown = 8;
  }
});

window.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  pointerX = e.clientX;
  pointerY = e.clientY;
});

window.addEventListener('pointerup', () => {
  pointerDown = false;
});
window.addEventListener('pointercancel', () => {
  pointerDown = false;
});

// Control panel bindings
const slCount = document.getElementById('sl-count');
const valCount = document.getElementById('val-count');
const slSpeed = document.getElementById('sl-speed');
const valSpeed = document.getElementById('val-speed');
const chipMound = document.getElementById('chip-mound');
const chipColumn = document.getElementById('chip-column');
const chipSolo = document.getElementById('chip-solo');

slCount.addEventListener('input', (e) => {
  targetCount = Number(e.target.value);
  valCount.textContent = String(targetCount);
  resetWorld();
});

slSpeed.addEventListener('input', (e) => {
  speedMult = Number(e.target.value);
  valSpeed.textContent = `${speedMult.toFixed(1)}×`;
});

function setMode(nextMode) {
  mode = nextMode;
  chipMound.classList.toggle('active', mode === 'mound');
  chipColumn.classList.toggle('active', mode === 'column');
  resetWorld();
}

chipMound.addEventListener('click', () => setMode('mound'));
chipColumn.addEventListener('click', () => setMode('column'));

chipSolo.addEventListener('click', () => {
  showSolo = !showSolo;
  chipSolo.classList.toggle('active', showSolo);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) {
      if (pointerDown && pointerY < groundScreenY - 6) {
        if (dragDropCooldown <= 0) {
          dropCluster(pointerX, pointerY, 3);
          dragDropCooldown = 6;
        } else {
          dragDropCooldown -= 1;
        }
      }
      stepPhysics();
    }
    updateMeta(false);
  }
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
