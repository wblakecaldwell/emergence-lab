import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1;
let scale = 1;
let R = 10;

let windSpeed = 1.1;
let windAngleDeg = 0;
let windAngle = 0;
let huddleCount = 140;

let penguins = [];
let snow = [];
let simTime = 0;

// Dragging state for live wind rotation
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragCurX = 0;
let dragCurY = 0;

function updateWindAngle(deg) {
  windAngleDeg = ((Math.round(deg) % 360) + 360) % 360;
  windAngle = (windAngleDeg * Math.PI) / 180;
  const sl = document.getElementById('sl-angle');
  const val = document.getElementById('val-angle');
  if (sl) sl.value = String(windAngleDeg);
  if (val) val.textContent = `${windAngleDeg}°`;
}

function initSnow() {
  const count = Math.max(55, Math.min(130, Math.floor((W * H) / 9000)));
  snow = [];
  for (let i = 0; i < count; i++) {
    snow.push({
      x: Math.random() * W,
      y: Math.random() * H,
      len: (10 + Math.random() * 24) * scale,
      speed: 2.2 + Math.random() * 3.4,
      alpha: 0.08 + Math.random() * 0.2,
      drift: (Math.random() - 0.5) * 0.35,
    });
  }
}

function resetWorld() {
  penguins = [];
  const cx = W * 0.5;
  const cy = H * 0.5;
  const spacing = R * 2.18;
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < huddleCount; i++) {
    const r = spacing * 0.56 * Math.sqrt(i + 0.5);
    const theta = i * golden;
    // Slightly elongated along wind axis for an organic teardrop huddle
    const ox = Math.cos(theta) * r * 1.08;
    const oy = Math.sin(theta) * r * 0.94;
    const cosW = Math.cos(windAngle);
    const sinW = Math.sin(windAngle);
    const px = cx + ox * cosW - oy * sinW;
    const py = cy + ox * sinW + oy * cosW;

    const normR = Math.min(1, r / (spacing * 0.56 * Math.sqrt(huddleCount)));
    const initialWarmth = Math.max(0.12, Math.min(0.95, 0.92 - normR * 0.72));

    penguins.push({
      x: px,
      y: py,
      vx: 0,
      vy: 0,
      warmth: initialWarmth,
      exposure: normR > 0.75 ? 0.6 : 0.1,
      state: 'huddle', // 'huddle' | 'relocating'
      side: oy >= 0 ? 1 : -1,
      relocTimer: 0,
      heading: windAngle + Math.PI + (Math.random() - 0.5) * 0.5,
      waddlePhase: Math.random() * Math.PI * 2,
    });
  }

  // Warmup so the thermal gradient and perimeter conveyor are immediately vivid
  for (let k = 0; k < 110; k++) {
    stepSimulation(true);
  }
}

function resize() {
  const fitted = fitCanvas(canvas, 2);
  const prevW = W || fitted.width;
  const prevH = H || fitted.height;
  W = fitted.width;
  H = fitted.height;
  dpr = fitted.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const minDim = Math.min(W, H);
  scale = Math.max(0.56, Math.min(1.18, minDim / 560));
  R = 10.2 * scale;

  initSnow();
  if (penguins.length === 0) {
    resetWorld();
  } else {
    const dx = (W - prevW) * 0.5;
    const dy = (H - prevH) * 0.5;
    for (let i = 0; i < penguins.length; i++) {
      penguins[i].x += dx;
      penguins[i].y += dy;
    }
  }
}

function stepSimulation(isWarmup = false) {
  simTime += 0.016;
  const wx = Math.cos(windAngle);
  const wy = Math.sin(windAngle);
  const pxW = -wy; // perpendicular to wind
  const pyW = wx;

  const n = penguins.length;
  if (n === 0) return;

  // Compute huddled centroid & approximate huddle radius
  let hCx = 0, hCy = 0, hCount = 0;
  for (let i = 0; i < n; i++) {
    if (penguins[i].state === 'huddle') {
      hCx += penguins[i].x;
      hCy += penguins[i].y;
      hCount++;
    }
  }
  if (hCount === 0) {
    hCx = W * 0.5;
    hCy = H * 0.5;
    hCount = 1;
  } else {
    hCx /= hCount;
    hCy /= hCount;
  }

  let maxAlong = R * 3;
  let maxPerp = R * 3;
  for (let i = 0; i < n; i++) {
    const p = penguins[i];
    if (p.state !== 'huddle') continue;
    const rx = p.x - hCx;
    const ry = p.y - hCy;
    const along = rx * wx + ry * wy;
    const perp = Math.abs(rx * pxW + ry * pyW);
    if (along > maxAlong) maxAlong = along;
    if (perp > maxPerp) maxPerp = perp;
  }

  const minSep = R * 2.08;
  const minSep2 = minSep * minSep;
  const shieldRange = R * 6.5;
  const shieldRange2 = shieldRange * shieldRange;
  const warmRange = R * 2.75;
  const warmRange2 = warmRange * warmRange;
  const packRange = R * 4.2;
  const packRange2 = packRange * packRange;

  let relocatingCount = 0;
  for (let i = 0; i < n; i++) {
    if (penguins[i].state === 'relocating') relocatingCount++;
  }
  const maxRelocating = Math.max(4, Math.floor(n * 0.14));

  for (let i = 0; i < n; i++) {
    const a = penguins[i];
    let shielding = 0;
    let closeNeighbors = 0;
    let fx = 0;
    let fy = 0;

    let cohX = 0, cohY = 0, cohN = 0;
    let nearestHuddleD2 = Infinity;
    let nearHx = 0, nearHy = 0;

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b = penguins[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;

      if (d2 < shieldRange2 && d2 > 0.001) {
        // Check if b is upwind of a (along -wind)
        const upwindProj = -(dx * wx + dy * wy);
        if (upwindProj > 0) {
          const lateral = Math.abs(dx * pxW + dy * pyW);
          if (lateral < R * 2.2) {
            const d = Math.sqrt(d2);
            const latFactor = 1 - lateral / (R * 2.2);
            const distFactor = 1 - d / shieldRange;
            shielding += latFactor * (0.45 + 0.55 * distFactor);
          }
        }
      }

      if (d2 < warmRange2) {
        closeNeighbors++;
      }

      // Soft-body separation
      if (d2 < minSep2 && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = (minSep - d) * 0.24;
        fx -= (dx / d) * push;
        fy -= (dy / d) * push;
      }

      // Local cohesion for huddled birds
      if (a.state === 'huddle' && b.state === 'huddle' && d2 < packRange2) {
        cohX += b.x;
        cohY += b.y;
        cohN++;
      }

      // Nearest huddled bird for relocating perimeter-hugging
      if (a.state === 'relocating' && b.state === 'huddle' && d2 < nearestHuddleD2) {
        nearestHuddleD2 = d2;
        nearHx = b.x;
        nearHy = b.y;
      }
    }

    const exposure = Math.max(0, Math.min(1, 1 - shielding * 0.85));
    a.exposure = a.exposure * 0.82 + exposure * 0.18;

    // Thermal dynamics: exposed windward birds chill; tightly surrounded birds warm up
    const heatLoss = a.exposure * windSpeed * 0.0145;
    const neighborWarmth = Math.min(1, closeNeighbors / 5.2);
    const heatGain = (0.002 + neighborWarmth * 0.0135) * (1 - a.exposure * 0.65);
    a.warmth = Math.max(0, Math.min(1, a.warmth + heatGain - heatLoss));

    const rx = a.x - hCx;
    const ry = a.y - hCy;
    const along = rx * wx + ry * wy;
    const perp = rx * pxW + ry * pyW;

    if (a.state === 'huddle') {
      // Gently pack together with nearby huddle neighbors
      if (cohN > 0) {
        fx += (cohX / cohN - a.x) * 0.012;
        fy += (cohY / cohN - a.y) * 0.012;
      }
      // Subtle global huddle cohesion so cluster never fractures
      fx += (hCx - a.x) * 0.0045;
      fy += (hCy - a.y) * 0.0045;

      // Freezing windward birds detach to relocate along the perimeter
      if (
        a.exposure > 0.48 &&
        a.warmth < 0.34 &&
        along < maxAlong * 0.35 &&
        relocatingCount < maxRelocating
      ) {
        const detachProb = (0.36 - a.warmth) * windSpeed * 0.09;
        if (Math.random() < detachProb) {
          a.state = 'relocating';
          a.relocTimer = 0;
          a.side = Math.abs(perp) < R * 0.7 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(perp);
          relocatingCount++;
        }
      }

      a.vx = (a.vx + fx) * 0.72;
      a.vy = (a.vy + fy) * 0.72;
      const maxSp = 0.75 * scale;
      const sp = Math.hypot(a.vx, a.vy);
      if (sp > maxSp) {
        a.vx = (a.vx / sp) * maxSp;
        a.vy = (a.vy / sp) * maxSp;
      }

      // Huddled birds turn their backs slightly to the wind
      const targetHeading = windAngle + Math.PI + Math.sin(simTime * 0.7 + i) * 0.12;
      a.heading = lerpAngle(a.heading, targetHeading, 0.06);
      a.waddlePhase += sp * 0.14;
    } else {
      // Relocating: shuffle along the perimeter from windward to leeward tail
      a.relocTimer++;
      const speed = (1.15 + 0.45 * Math.min(1.6, windSpeed)) * scale;

      // Target a point curving around the flank and tucking into the leeward pocket
      const leeTargetX = hCx + wx * (maxAlong + R * 1.1);
      const leeTargetY = hCy + wy * (maxAlong + R * 1.1);

      if (along < maxAlong * 0.55) {
        // Move downwind while hugging the outer perimeter on our chosen flank
        let tx = wx * 0.92 + pxW * a.side * 0.34;
        let ty = wy * 0.92 + pyW * a.side * 0.34;

        // Hug nearest huddled neighbor at ~2.5*R
        if (nearestHuddleD2 < Infinity) {
          const nd = Math.sqrt(nearestHuddleD2) || 1;
          const desired = R * 2.45;
          const radialErr = (nd - desired) / (R * 3.0);
          tx += ((nearHx - a.x) / nd) * radialErr * 1.25;
          ty += ((nearHy - a.y) / nd) * radialErr * 1.25;
        }
        const tl = Math.hypot(tx, ty) || 1;
        fx += (tx / tl) * speed * 0.32;
        fy += (ty / tl) * speed * 0.32;
      } else {
        // Tuck inward into the sheltered leeward side
        const dxL = leeTargetX - a.x;
        const dyL = leeTargetY - a.y;
        const dl = Math.hypot(dxL, dyL) || 1;
        fx += (dxL / dl) * speed * 0.36;
        fy += (dyL / dl) * speed * 0.36;
      }

      a.vx = (a.vx + fx) * 0.8;
      a.vy = (a.vy + fy) * 0.8;
      const sp = Math.hypot(a.vx, a.vy);
      if (sp > speed) {
        a.vx = (a.vx / sp) * speed;
        a.vy = (a.vy / sp) * speed;
      }

      if (sp > 0.1) {
        a.heading = lerpAngle(a.heading, Math.atan2(a.vy, a.vx), 0.18);
      }
      a.waddlePhase += sp * 0.36;

      // Rejoin huddle once tucked safely on the leeward side (or if timer expires)
      const reachedLee =
        along > maxAlong * 0.32 &&
        Math.abs(perp) < maxPerp * 0.88 &&
        closeNeighbors >= 2 &&
        a.exposure < 0.42;
      if (reachedLee || a.relocTimer > 340) {
        a.state = 'huddle';
      }
    }

    a.x += a.vx;
    a.y += a.vy;
  }

  // Smoothly recenter the whole huddle in the viewport so the downwind conveyor
  // never drifts offscreen (like a tracking camera over the colony)
  const driftX = (W * 0.5 - hCx) * 0.035;
  const driftY = (H * 0.5 - hCy) * 0.035;
  for (let i = 0; i < n; i++) {
    penguins[i].x += driftX;
    penguins[i].y += driftY;
  }

  // Advance snow streaks
  if (!isWarmup) {
    const sMult = 0.55 + windSpeed * 1.35;
    for (let i = 0; i < snow.length; i++) {
      const s = snow[i];
      s.x += (wx * s.speed + pxW * s.drift) * sMult;
      s.y += (wy * s.speed + pyW * s.drift) * sMult;
      if (s.x < -40) s.x += W + 80;
      else if (s.x > W + 40) s.x -= W + 80;
      if (s.y < -40) s.y += H + 80;
      else if (s.y > H + 40) s.y -= H + 80;
    }
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

// Map warmth [0..1] -> deep icy blue -> pale frost -> cozy warm amber-gold
function warmthColor(w, alpha = 1) {
  let r, g, b;
  if (w < 0.45) {
    const t = w / 0.45;
    // Deep icy blue (#38bdf8 / #60a5fa) -> soft lavender-ice (#93c5fd)
    r = Math.round(56 + (165 - 56) * t);
    g = Math.round(152 + (196 - 152) * t);
    b = Math.round(248 + (235 - 248) * t);
  } else {
    const t = (w - 0.45) / 0.55;
    // Soft frost -> warm amber-gold (#fbbf24 / #f59e0b)
    r = Math.round(165 + (251 - 165) * t);
    g = Math.round(196 + (178 - 196) * t);
    b = Math.round(235 + (48 - 235) * t);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function draw() {
  // Deep polar twilight backdrop
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  bg.addColorStop(0, '#0f1c34');
  bg.addColorStop(0.55, '#091224');
  bg.addColorStop(1, '#050913');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle snow ground texture glow under huddle
  const wx = Math.cos(windAngle);
  const wy = Math.sin(windAngle);

  // Pass 1: Thermal aura halos beneath penguins (additive warmth/cold field)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < penguins.length; i++) {
    const p = penguins[i];
    const auraR = R * (2.5 + p.warmth * 0.9);
    const grad = ctx.createRadialGradient(p.x, p.y, R * 0.2, p.x, p.y, auraR);
    const baseAlpha = p.warmth > 0.55 ? 0.14 + p.warmth * 0.1 : 0.1 + (1 - p.warmth) * 0.1;
    grad.addColorStop(0, warmthColor(p.warmth, baseAlpha));
    grad.addColorStop(1, warmthColor(p.warmth, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass 2: Cute top-down emperor penguin silhouettes
  for (let i = 0; i < penguins.length; i++) {
    const p = penguins[i];
    const waddle = Math.sin(p.waddlePhase) * (p.state === 'relocating' ? 0.22 : 0.05);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.heading + waddle);

    // Thermal rim halo around body
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.06, 0, Math.PI * 2);
    ctx.strokeStyle = warmthColor(p.warmth, p.state === 'relocating' ? 0.85 : 0.55);
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.stroke();

    // Little flippers on sides
    ctx.fillStyle = '#0c1424';
    ctx.beginPath();
    ctx.ellipse(-R * 0.05, -R * 0.88, R * 0.42, R * 0.18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-R * 0.05, R * 0.88, R * 0.42, R * 0.18, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Dark navy back (oval body)
    ctx.fillStyle = '#0d1526';
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.96, R * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white belly edge at front
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(R * 0.32, 0, R * 0.56, R * 0.62, 0, -Math.PI * 0.52, Math.PI * 0.52);
    ctx.fill();

    // Subtle warm golden-amber emperor ear patches (glow warmer in core)
    ctx.fillStyle = warmthColor(Math.min(1, p.warmth * 0.85 + 0.15), 0.92);
    ctx.beginPath();
    ctx.ellipse(R * 0.12, -R * 0.36, R * 0.22, R * 0.12, 0.3, 0, Math.PI * 2);
    ctx.ellipse(R * 0.12, R * 0.36, R * 0.22, R * 0.12, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Dark head cap
    ctx.fillStyle = '#080e1a';
    ctx.beginPath();
    ctx.arc(R * 0.18, 0, R * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Tiny pointed beak
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(R * 0.82, 0);
    ctx.lineTo(R * 0.52, -R * 0.13);
    ctx.lineTo(R * 0.52, R * 0.13);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Pass 3: Drifting Antarctic wind-snow streaks
  ctx.save();
  ctx.lineCap = 'round';
  const streakMult = 0.65 + windSpeed * 0.7;
  for (let i = 0; i < snow.length; i++) {
    const s = snow[i];
    const len = s.len * streakMult;
    ctx.strokeStyle = `rgba(196, 224, 255, ${s.alpha})`;
    ctx.lineWidth = Math.max(0.8, 1.15 * scale);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + wx * len, s.y + wy * len);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle wind-direction indicator (bottom-left, hidden in capture mode)
  if (!document.documentElement.classList.contains('capture-mode')) {
    drawWindCompass();
  }

  // Live drag vector indicator while rotating wind
  if (isDragging) {
    const dx = dragCurX - dragStartX;
    const dy = dragCurY - dragStartY;
    if (Math.hypot(dx, dy) > 12) {
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(dragStartX, dragStartY);
      ctx.lineTo(dragCurX, dragCurY);
      ctx.stroke();
      ctx.setLineDash([]);

      const ang = Math.atan2(dy, dx);
      ctx.translate(dragCurX, dragCurY);
      ctx.rotate(ang);
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -5);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawWindCompass() {
  const cx = 42;
  const cy = H - 42;
  const r = 20;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(14, 17, 28, 0.52)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(windAngle);
  ctx.strokeStyle = '#60a5fa';
  ctx.fillStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(9, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(4, -4.5);
  ctx.lineTo(4, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Pointer interaction: drag anywhere to rotate wind direction live
canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragCurX = e.clientX;
  dragCurY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  dragCurX = e.clientX;
  dragCurY = e.clientY;
  const dx = dragCurX - dragStartX;
  const dy = dragCurY - dragStartY;
  if (dx * dx + dy * dy > 144) {
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    updateWindAngle(deg);
  }
});

canvas.addEventListener('pointerup', () => {
  isDragging = false;
});
canvas.addEventListener('pointercancel', () => {
  isDragging = false;
});

// Controls
document.getElementById('sl-wind').addEventListener('input', (e) => {
  windSpeed = Number(e.target.value);
  document.getElementById('val-wind').textContent = `${windSpeed.toFixed(1)}×`;
});

document.getElementById('sl-angle').addEventListener('input', (e) => {
  updateWindAngle(Number(e.target.value));
});

document.getElementById('sl-count').addEventListener('input', (e) => {
  huddleCount = Number(e.target.value);
  document.getElementById('val-count').textContent = huddleCount;
  resetWorld();
  shell.setMeta(`${huddleCount} penguins · thermal conveyor belt`);
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) stepSimulation(false);
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
