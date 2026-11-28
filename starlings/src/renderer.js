export class MurmurationRenderer {
  constructor(canvas, theme) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.theme = theme;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Offscreen sky + grain cache
    this.skyCache = document.createElement('canvas');
    this.skyCtx = this.skyCache.getContext('2d');

    // Reusable sort & projection buffers
    this.maxBirds = 1600;
    this.order = new Int32Array(this.maxBirds);
    this.projX = new Float32Array(this.maxBirds);
    this.projY = new Float32Array(this.maxBirds);
    this.projScale = new Float32Array(this.maxBirds);
    this.projDepth = new Float32Array(this.maxBirds);

    // Drifting atmospheric clouds / mist wisps
    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: Math.random(),
      y: 0.12 + (i / 9) * 0.62 + (Math.random() - 0.5) * 0.08,
      rx: 0.16 + Math.random() * 0.22,
      ry: 0.025 + Math.random() * 0.045,
      speed: 0.0025 + Math.random() * 0.0045,
      dark: i % 3 === 0,
    }));

    // Deterministic winter reeds along the bottom horizon for scale
    this.reeds = [];
    this._generateReeds();

    // Swipe trail ribbon points for delicate air-wake visual
    this.wakePoints = [];

    this.resize(this.width, this.height);
  }

  _generateReeds() {
    this.reeds = [];
    const count = 95;
    for (let i = 0; i < count; i++) {
      // Cluster reeds more heavily near the left and right edges, leaving center airy
      const u = i / (count - 1);
      const edgeWeight = Math.pow(Math.abs(u - 0.5) * 2, 1.35);
      const h = 16 + edgeWeight * 58 + Math.random() * 32;
      this.reeds.push({
        u: u + (Math.random() - 0.5) * 0.015,
        height: h,
        lean: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        width: 1.0 + Math.random() * 1.4,
        hasPlume: Math.random() < 0.34,
      });
    }
  }

  setTheme(theme) {
    this.theme = theme;
    this._rebuildSkyCache();
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._rebuildSkyCache();
  }

  addWakePoint(x, y, speed) {
    this.wakePoints.push({ x, y, speed, age: 0, maxAge: 0.42 });
    if (this.wakePoints.length > 36) this.wakePoints.shift();
  }

  _rebuildSkyCache() {
    const w = Math.max(1, Math.round(this.width));
    const h = Math.max(1, Math.round(this.height));
    this.skyCache.width = w;
    this.skyCache.height = h;
    const ctx = this.skyCtx;
    const theme = this.theme;

    // 1. Base vertical sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    for (const stop of theme.skyStops) {
      grad.addColorStop(stop.offset, stop.color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft low-sun / mist luminosity glow
    const gx = theme.sunGlow.x * w;
    const gy = theme.sunGlow.y * h;
    const gr = theme.sunGlow.radius * Math.max(w, h);
    const sunGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    sunGrad.addColorStop(0, theme.sunGlow.inner);
    sunGrad.addColorStop(0.45, theme.sunGlow.mid);
    sunGrad.addColorStop(1, theme.sunGlow.outer);
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Subtle organic film grain / rice-paper fiber texture
    const grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const gCtx = grainTile.getContext('2d');
    const img = gCtx.createImageData(128, 128);
    const data = img.data;
    const alpha = Math.round(theme.grainAlpha * 255);
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = Math.round(Math.random() * alpha);
    }
    gCtx.putImageData(img, 0, 0);
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
  }

  render(flock, dt) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const theme = this.theme;
    const n = flock.count;

    // 1. Draw cached twilight / sumi-e / stormlight sky
    ctx.drawImage(this.skyCache, 0, 0, w, h);

    // 2. Drifting atmospheric clouds / mist wisps
    this._drawClouds(ctx, w, h, dt, theme);

    // 3. Draw subtle thermal updraft & swipe air-wake
    this._drawInteractions(ctx, flock, dt, theme);

    // 4. Draw crisp living starling silhouettes (flapping, gliding, banking & shimmering)
    const cx = w * 0.5;
    const cy = h * 0.5;
    const [nr, ng, nb] = theme.birdNear;
    const [sr, sg, sb] = theme.birdSecond;
    const [gr, gg, gb] = theme.glintColor;
    const [gsr, gsg, gsb] = theme.glintSecond;
    const glintMult = theme.glintStrength * flock.shimmerScale;

    for (let i = 0; i < n; i++) {
      const sx = cx + flock.x[i];
      const sy = cy + flock.y[i];

      // Cull off-screen
      if (sx < -24 || sx > w + 24 || sy < -24 || sy > h + 24) continue;

      const isSecond = flock.species[i] === 1;
      const baseR = isSecond ? sr : nr;
      const baseG = isSecond ? sg : ng;
      const baseB = isSecond ? sb : nb;
      const glR = isSecond ? gsr : gr;
      const glG = isSecond ? gsg : gg;
      const glB = isSecond ? gsb : gb;

      const scale = flock.size[i] * (isSecond ? 1.04 : 1.0);
      const glintAmt = Math.min(1, flock.glint[i] * glintMult);

      // Crisp silhouette color, catching subtle glint light only on sharp banking turns
      const r = Math.round(baseR + (glR - baseR) * glintAmt * 0.72);
      const g = Math.round(baseG + (glG - baseG) * glintAmt * 0.72);
      const b = Math.round(baseB + (glB - baseB) * glintAmt * 0.72);

      // Heading in screen space
      const angle = Math.atan2(flock.vy[i], flock.vx[i]);

      // Wing articulation: flapping vs swept aerodynamic glide + banking asymmetry
      const glide = flock.glide[i];
      const bank = flock.bank[i];
      const flap = Math.sin(flock.wingPhase[i]) * (1 - glide * 0.85);

      const wingSpan = (4.6 + (1 - glide) * 1.1) * scale;
      const bodyLen = 3.1 * scale;
      const sweepBack = (-2.2 - glide * 1.35 - Math.abs(flap) * 0.75) * scale;

      // Banking foreshortens one wing and extends the other
      const leftSpan = wingSpan * (1 - bank * 0.34);
      const rightSpan = wingSpan * (1 + bank * 0.34);
      const wingTipBend = flap * 2.5 * scale;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);

      // Sleek crescent starling silhouette (crisp tapered wings & slender body)
      ctx.fillStyle = `rgba(${r},${g},${b},0.94)`;
      ctx.beginPath();
      // Beak / head
      ctx.moveTo(bodyLen, 0);
      // Left wing leading edge to tip
      ctx.quadraticCurveTo(bodyLen * 0.2, -leftSpan * 0.42, sweepBack + wingTipBend * 0.35, -leftSpan);
      // Left wing trailing edge (swept in tighter for graceful crescent wings)
      ctx.quadraticCurveTo(sweepBack * 0.25, -leftSpan * 0.2, -bodyLen * 0.95, 0);
      // Right wing trailing edge to tip
      ctx.quadraticCurveTo(sweepBack * 0.25, rightSpan * 0.2, sweepBack + wingTipBend * 0.35, rightSpan);
      // Right wing leading edge back to beak
      ctx.quadraticCurveTo(bodyLen * 0.2, rightSpan * 0.42, bodyLen, 0);
      ctx.closePath();
      ctx.fill();

      // Crisp iridescent banking wing-edge glint (the "shimmer wave")
      if (glintAmt > 0.16) {
        const gAlpha = Math.min(0.92, (glintAmt - 0.14) * 0.95);
        ctx.strokeStyle = `rgba(${glR},${glG},${glB},${gAlpha.toFixed(2)})`;
        ctx.lineWidth = Math.max(0.7, 0.95 * scale);
        ctx.beginPath();
        ctx.moveTo(bodyLen * 0.72, 0);
        ctx.quadraticCurveTo(bodyLen * 0.15, -leftSpan * 0.4, sweepBack + wingTipBend * 0.35, -leftSpan);
        ctx.moveTo(bodyLen * 0.72, 0);
        ctx.quadraticCurveTo(bodyLen * 0.15, rightSpan * 0.4, sweepBack + wingTipBend * 0.35, rightSpan);
        ctx.stroke();
      }

      ctx.restore();
    }

    // 5. Draw live diving peregrine hawks (visible raptor silhouette + air-wake)
    this._drawHawks(ctx, flock, theme);

    // 6. Grounded horizon silhouette (distant ridge, lone winter tree, swaying reeds)
    this._drawHorizon(ctx, w, h, flock.time, theme);
  }

  _drawClouds(ctx, w, h, dt, theme) {
    const windSpeed = 0.5 + theme.windBias * 2.2;
    for (const c of this.clouds) {
      c.x += c.speed * windSpeed * dt;
      if (c.x - c.rx > 1.15) c.x = -c.rx - 0.15;

      const x = c.x * w;
      const y = c.y * h;
      const rx = c.rx * w;
      const ry = c.ry * h;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, c.dark ? theme.cloudShadow : theme.cloudColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawInteractions(ctx, flock, dt, theme) {
    // 1. Subtle air-wake ribbon from fast swipes
    for (let i = this.wakePoints.length - 1; i >= 0; i--) {
      this.wakePoints[i].age += dt;
      if (this.wakePoints[i].age >= this.wakePoints[i].maxAge) {
        this.wakePoints.splice(i, 1);
      }
    }

    if (this.wakePoints.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.wakePoints.length; i++) {
        const p0 = this.wakePoints[i - 1];
        const p1 = this.wakePoints[i];
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        if (dist > 140) continue; // Separate distinct swipes

        const life = 1 - p1.age / p1.maxAge;
        ctx.strokeStyle = theme.wakeColor;
        ctx.globalAlpha = life * life * 0.85;
        ctx.lineWidth = 1.5 + life * 4.5;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Subtle ascending rings for press-and-hold rising thermal
    if (flock.thermal.strength > 0.03) {
      const tx = this.width * 0.5 + flock.thermal.x;
      const ty = this.height * 0.5 + flock.thermal.y;
      const s = flock.thermal.strength;

      ctx.save();
      ctx.strokeStyle = theme.thermalColor;
      for (let r = 0; r < 3; r++) {
        const phase = (flock.time * 0.55 + r / 3) % 1;
        const radius = 28 + phase * 110;
        const liftY = ty - phase * 42;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * s * 0.7;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(tx, liftY, radius, radius * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawHawks(ctx, flock, theme) {
    if (!flock.hawks || flock.hawks.length === 0) return;
    const list = flock.hawks;

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const [nr, ng, nb] = theme.birdNear;
    const [gr, gg, gb] = theme.glintColor;

    for (const hawk of list) {
      const sx = cx + hawk.x;
      const sy = cy + hawk.y;

      // Subtle air-wake ribbon trailing the hawk during fast dives
      if (hawk.trail && hawk.trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = theme.wakeColor;
        for (let i = 1; i < hawk.trail.length; i++) {
          const p0 = hawk.trail[i - 1];
          const p1 = hawk.trail[i];
          const life = Math.max(0, 1 - p1.age / 0.34);
          ctx.globalAlpha = life * life * 0.65;
          ctx.lineWidth = 1.2 + life * 4.2;
          ctx.beginPath();
          ctx.moveTo(cx + p0.x, cy + p0.y);
          ctx.lineTo(cx + p1.x, cy + p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw peregrine falcon silhouette:
      // Wide soaring wings while patrolling/climbing; tight tucked scythe wings while stooping!
      const angle = Math.atan2(hawk.vy, hawk.vx);
      const tuck = hawk.tuck ?? 0.9;
      const flap = Math.sin(hawk.wingPhase || 0) * (1 - tuck * 0.9) * 3.8;
      const span = 27 - tuck * 8.5 + flap * 0.35;
      const tipSweep = -4.5 - tuck * 7.5 + flap * 0.6;
      const bodyLen = 13.5;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);

      ctx.fillStyle = `rgba(${nr},${ng},${nb},0.97)`;
      ctx.beginPath();
      // Pointed falcon head & beak
      ctx.moveTo(bodyLen, 0);
      // Left swept scythe wing leading edge
      ctx.bezierCurveTo(bodyLen * 0.48, -span * 0.38, -1, -span * 0.84, tipSweep, -span);
      // Left wing trailing edge into narrow waist
      ctx.quadraticCurveTo(tipSweep * 0.45, -span * 0.3, -8.5, -2.3);
      // Tapered fanned falcon tail
      ctx.lineTo(-18, -4.4 + tuck * 1.1);
      ctx.quadraticCurveTo(-19.8, 0, -18, 4.4 - tuck * 1.1);
      ctx.lineTo(-8.5, 2.3);
      // Right wing trailing edge to tip
      ctx.quadraticCurveTo(tipSweep * 0.45, span * 0.3, tipSweep, span);
      // Right swept scythe wing leading edge back to beak
      ctx.bezierCurveTo(-1, span * 0.84, bodyLen * 0.48, span * 0.38, bodyLen, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle leading-edge catchlight on the raptor's wings
      ctx.strokeStyle = `rgba(${gr},${gg},${gb},${(0.32 + tuck * 0.32).toFixed(2)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(bodyLen * 0.8, 0);
      ctx.bezierCurveTo(bodyLen * 0.42, -span * 0.36, -1, -span * 0.82, tipSweep, -span);
      ctx.moveTo(bodyLen * 0.8, 0);
      ctx.bezierCurveTo(bodyLen * 0.42, span * 0.36, -1, span * 0.82, tipSweep, span);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawHorizon(ctx, w, h, time, theme) {
    const baseY = h;

    // Distant gentle hills / misty ridge
    ctx.fillStyle = theme.horizonFar;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 28) {
      const u = x / w;
      const ridge =
        Math.sin(u * 4.2 + 0.6) * 14 +
        Math.sin(u * 9.5 + 1.8) * 6 +
        Math.cos(u * 2.1) * 12;
      ctx.lineTo(x, baseY - 34 - ridge);
    }
    ctx.lineTo(w, baseY);
    ctx.closePath();
    ctx.fill();

    // Closer low dark bank
    ctx.fillStyle = theme.horizonMid;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 24) {
      const u = x / w;
      const bank = Math.sin(u * 5.8 + 2.2) * 8 + Math.cos(u * 11.4) * 3.5;
      ctx.lineTo(x, baseY - 16 - bank);
    }
    ctx.lineTo(w, baseY);
    ctx.closePath();
    ctx.fill();

    // Lone minimalist skeletal winter tree on right-third for quiet scale
    const treeX = w * 0.82;
    const treeBaseY = baseY - 14;
    const treeH = Math.min(82, h * 0.11);
    ctx.save();
    ctx.strokeStyle = theme.horizonNear;
    ctx.lineCap = 'round';
    this._drawBranch(ctx, treeX, treeBaseY, -Math.PI * 0.5 + 0.04, treeH * 0.42, 3.2, 3);
    ctx.restore();

    // Gently wind-swaying winter reeds along the bottom edge
    const wind = 1 + theme.windBias * 2.4;
    ctx.save();
    ctx.strokeStyle = theme.horizonNear;
    ctx.fillStyle = theme.horizonNear;
    ctx.lineCap = 'round';

    for (const reed of this.reeds) {
      const rx = reed.u * w;
      const sway = Math.sin(time * (1.1 + wind * 0.45) + reed.phase + reed.u * 4) * (4.5 * wind);
      const tipX = rx + reed.lean + sway;
      const tipY = baseY - reed.height;

      ctx.lineWidth = reed.width;
      ctx.beginPath();
      ctx.moveTo(rx, baseY + 2);
      ctx.quadraticCurveTo(rx + reed.lean * 0.35 + sway * 0.35, baseY - reed.height * 0.55, tipX, tipY);
      ctx.stroke();

      if (reed.hasPlume) {
        ctx.beginPath();
        ctx.ellipse(tipX, tipY + 4, 1.9, 5.2, (reed.lean + sway) * 0.015, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawBranch(ctx, x, y, angle, len, width, depth) {
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (depth <= 0) return;
    this._drawBranch(ctx, x2, y2, angle - 0.46, len * 0.72, width * 0.65, depth - 1);
    this._drawBranch(ctx, x2, y2, angle + 0.38, len * 0.68, width * 0.65, depth - 1);
  }
}
