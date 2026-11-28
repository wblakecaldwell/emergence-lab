const MAX_BIRDS = 1600;
const MAX_K = 16;

// 2D spatial hash grid constants (fast O(1) neighbor lookup)
const CELL_SIZE = 84;
const GRID_DIM_X = 28;
const GRID_DIM_Y = 18;
const GRID_TOTAL = GRID_DIM_X * GRID_DIM_Y;

const CHOREO_MODES = ['figure8', 'splitCross', 'waveWhip', 'risingCurl'];

export class StarlingFlock {
  constructor(width, height, initialCount = 850) {
    this.width = width;
    this.height = height;
    this.count = Math.min(initialCount, MAX_BIRDS);

    // Configurable biological parameters
    this.kNeighbors = 7; // Real starlings track ~7 topological neighbors
    this.cohesionScale = 1.0;
    this.shimmerScale = 1.0;
    this.windBias = 0.18;

    // Feature toggles
    this.autoHawkEnabled = true;
    this.dualFlock = false;

    // Flat typed arrays for zero-GC 60fps simulation
    this.x = new Float32Array(MAX_BIRDS);
    this.y = new Float32Array(MAX_BIRDS);
    this.vx = new Float32Array(MAX_BIRDS);
    this.vy = new Float32Array(MAX_BIRDS);
    this.ax = new Float32Array(MAX_BIRDS);
    this.ay = new Float32Array(MAX_BIRDS);

    // Visual / biological state per bird
    this.species = new Uint8Array(MAX_BIRDS); // 0 = primary starlings, 1 = secondary flock in dual mode
    this.wingPhase = new Float32Array(MAX_BIRDS);
    this.wingFreq = new Float32Array(MAX_BIRDS);
    this.glide = new Float32Array(MAX_BIRDS); // 0 = flapping, 1 = full swept glide
    this.bank = new Float32Array(MAX_BIRDS);  // -1..1 roll angle
    this.glint = new Float32Array(MAX_BIRDS); // 0..1 banking iridescent flash
    this.alert = new Float32Array(MAX_BIRDS); // 0..1 propagating turn wave
    this.nextAlert = new Float32Array(MAX_BIRDS);
    this.size = new Float32Array(MAX_BIRDS);
    this.wanderSeed = new Float32Array(MAX_BIRDS);

    // Spatial hash linked list
    this.gridHead = new Int32Array(GRID_TOTAL);
    this.gridNext = new Int32Array(MAX_BIRDS);

    // Scratch arrays for k-nearest neighbor search
    this._topIdx = new Int32Array(MAX_K);
    this._topDistSq = new Float32Array(MAX_K);

    // Dynamic Ribbon Choreography state
    this.time = 0;
    this.choreoIndex = 0;
    this.choreoTimer = 0;
    this.choreoDuration = 10.5;
    this.currentA = { x: 0, y: 0, tx: 1, ty: 0 };
    this.currentB = { x: 0, y: 0, tx: -1, ty: 0 };
    this.splitFactor = 0; // 0 = unified ribbon, 1 = split into two crossing ribbons

    // Tactile interactions & hawks
    this.swipes = []; // { x, y, vx, vy, speed, age, maxAge }
    this.hawks = [];  // Diving hawks streaking in from offscreen and exiting offscreen
    this.nextAutoHawkIn = 5.5 + Math.random() * 4.0;
    this.thermal = { active: false, x: 0, y: 0, strength: 0 };

    // Telemetry for procedural audio
    this.nearDensity = 0;
    this.avgSpeed = 0;
    this.swipeEnergy = 0;

    this._initBirds(0, MAX_BIRDS);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  setCount(newCount) {
    const clamped = Math.max(100, Math.min(MAX_BIRDS, Math.round(newCount)));
    if (clamped > this.count) {
      this._initBirds(this.count, clamped, true);
    }
    this.count = clamped;
  }

  setAutoHawk(enabled) {
    this.autoHawkEnabled = Boolean(enabled);
    if (this.autoHawkEnabled) {
      this.nextAutoHawkIn = Math.min(this.nextAutoHawkIn, 4.0);
    }
  }

  setDualFlock(enabled) {
    this.dualFlock = Boolean(enabled);
    for (let i = 0; i < MAX_BIRDS; i++) {
      this.species[i] = this.dualFlock ? (i & 1) : 0;
    }
    if (this.dualFlock) {
      // Gently nudge the two flocks in opposing sweeps so the braid starts immediately
      for (let i = 0; i < this.count; i++) {
        const s = this.species[i] === 0 ? 1 : -1;
        this.vx[i] += s * 70;
        this.vy[i] -= s * 30;
      }
    }
  }

  _initBirds(start, end, nearExisting = false) {
    const cx = nearExisting ? this.currentA.x : 0;
    const cy = nearExisting ? this.currentA.y : -this.height * 0.08;
    const spreadX = Math.min(this.width * 0.26, 260);
    const spreadY = Math.min(this.height * 0.16, 140);

    for (let i = start; i < end; i++) {
      const sp = this.dualFlock ? (i & 1) : 0;
      this.species[i] = sp;

      const u = (i - start) / Math.max(1, end - start);
      const ribbonAngle = u * Math.PI * 2 + (sp ? Math.PI : 0);
      const jitterR = 18 + Math.random() * 55;
      const jitterA = Math.random() * Math.PI * 2;

      this.x[i] = cx + Math.sin(ribbonAngle) * spreadX + Math.cos(jitterA) * jitterR;
      this.y[i] = cy + Math.sin(ribbonAngle * 2) * spreadY * 0.65 + Math.sin(jitterA) * jitterR * 0.7;

      // Align initial velocity along the figure-8 tangent so they start as a flowing ribbon
      const tx = Math.cos(ribbonAngle) * spreadX;
      const ty = Math.cos(ribbonAngle * 2) * 2 * spreadY * 0.65;
      const tLen = Math.hypot(tx, ty) || 1;
      const speed = 165 + Math.random() * 45;
      this.vx[i] = (tx / tLen) * speed;
      this.vy[i] = (ty / tLen) * speed;

      this.wingPhase[i] = Math.random() * Math.PI * 2;
      this.wingFreq[i] = 10.5 + Math.random() * 3.2;
      this.glide[i] = Math.random() * 0.2;
      this.bank[i] = 0;
      this.glint[i] = 0;
      this.alert[i] = 0;
      this.size[i] = 0.84 + Math.random() * 0.32;
      this.wanderSeed[i] = Math.random() * Math.PI * 2;
    }
  }

  addSwipeImpulse(screenX, screenY, vx, vy) {
    const wx = screenX - this.width * 0.5;
    const wy = screenY - this.height * 0.5;
    const speed = Math.hypot(vx, vy);
    if (speed < 80) return;

    this.swipes.push({
      x: wx,
      y: wy,
      vx,
      vy,
      speed: Math.min(speed, 2600),
      age: 0,
      maxAge: 0.42,
    });
    if (this.swipes.length > 28) {
      this.swipes.shift();
    }
    this.swipeEnergy = Math.min(1, this.swipeEnergy + Math.min(0.45, speed / 2200));
  }

  _sampleFlockTarget(preferSpecies = -1) {
    let sx = 0, sy = 0, samples = 0;
    const step = Math.max(1, Math.floor(this.count / 100));
    for (let i = 0; i < this.count; i += step) {
      if (preferSpecies !== -1 && this.species[i] !== preferSpecies) continue;
      sx += this.x[i];
      sy += this.y[i];
      samples++;
    }
    if (samples === 0) return { x: 0, y: -this.height * 0.06 };
    return {
      x: sx / samples + (Math.random() - 0.5) * 85,
      y: sy / samples + (Math.random() - 0.5) * 65,
    };
  }

  triggerHawkDive() {
    const target = this._sampleFlockTarget();

    // Pick a completely random approach direction around the sky
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = Math.hypot(this.width, this.height) * 0.62;
    const startX = target.x - Math.cos(angle) * spawnDist;
    const startY = target.y - Math.sin(angle) * spawnDist;

    const speed = 780 + Math.random() * 190;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const curve = (Math.random() < 0.5 ? -1 : 1) * (0.22 + Math.random() * 0.32);

    this.hawks.push({
      x: startX,
      y: startY,
      vx,
      vy,
      speed,
      curve,
      tuck: 0.92,
      wingPhase: 0,
      age: 0,
      maxAge: (spawnDist * 2.25) / speed,
      trail: [],
    });
    this.swipeEnergy = Math.min(1, this.swipeEnergy + 0.85);
  }

  setThermal(active, screenX, screenY) {
    this.thermal.active = active;
    if (active) {
      this.thermal.x = screenX - this.width * 0.5;
      this.thermal.y = screenY - this.height * 0.5;
    }
  }

  _updateChoreography(dt) {
    this.choreoTimer += dt;
    if (this.choreoTimer >= this.choreoDuration) {
      this.choreoTimer = 0;
      this.choreoIndex = (this.choreoIndex + 1) % CHOREO_MODES.length;
      this.choreoDuration = 9.0 + Math.random() * 5.0;
    }

    const mode = CHOREO_MODES[this.choreoIndex];
    const t = this.time;
    const spanX = this.width * 0.34;
    const spanY = this.height * 0.22;
    const liftY = -this.height * 0.08;

    let ax, ay, tax, tay;
    let bx, by, tbx, tby;
    let targetSplit = this.dualFlock ? 1 : 0;

    if (mode === 'figure8') {
      // Sweeping infinity-loop ribbon
      const w = 0.42;
      ax = Math.sin(t * w) * spanX;
      ay = liftY + Math.sin(t * w * 2) * spanY * 0.72;
      tax = Math.cos(t * w) * spanX * w;
      tay = Math.cos(t * w * 2) * spanY * 0.72 * w * 2;

      // Counter-phase figure-8 for dual-flock braiding
      bx = Math.sin(t * w + Math.PI) * spanX;
      by = liftY + Math.sin((t * w + Math.PI) * 2) * spanY * 0.72;
      tbx = Math.cos(t * w + Math.PI) * spanX * w;
      tby = Math.cos((t * w + Math.PI) * 2) * spanY * 0.72 * w * 2;
    } else if (mode === 'splitCross') {
      // Pull apart into two streams, then cross straight through each other
      targetSplit = 1;
      const w = 0.5;
      ax = Math.sin(t * w) * spanX * 1.05;
      ay = liftY + Math.cos(t * w * 1.5) * spanY * 0.78;
      tax = Math.cos(t * w) * spanX * w;
      tay = -Math.sin(t * w * 1.5) * spanY * 0.78 * w * 1.5;

      bx = -ax;
      by = liftY - Math.cos(t * w * 1.5) * spanY * 0.65;
      tbx = -tax;
      tby = -tay;
    } else if (mode === 'waveWhip') {
      // Long undulating horizontal whip across the sky
      const w = 0.36;
      ax = Math.sin(t * w) * spanX * 1.12;
      ay = liftY + Math.sin(t * 1.15) * spanY * 0.55;
      tax = Math.cos(t * w) * spanX * 1.12 * w;
      tay = Math.cos(t * 1.15) * spanY * 0.55 * 1.15;

      bx = Math.cos(t * w) * spanX * 1.02;
      by = liftY - Math.sin(t * 1.05) * spanY * 0.55;
      tbx = -Math.sin(t * w) * spanX * 1.02 * w;
      tby = -Math.cos(t * 1.05) * spanY * 0.55 * 1.05;
    } else {
      // risingCurl: asymmetric soaring arc that folds back on itself
      const w = 0.46;
      ax = Math.cos(t * w) * spanX * 0.92 + Math.sin(t * w * 2) * spanX * 0.24;
      ay = liftY + Math.sin(t * w) * spanY * 0.85 - Math.cos(t * w * 2) * spanY * 0.22;
      tax = -Math.sin(t * w) * spanX * 0.92 * w + Math.cos(t * w * 2) * spanX * 0.48 * w;
      tay = Math.cos(t * w) * spanY * 0.85 * w + Math.sin(t * w * 2) * spanY * 0.44 * w;

      bx = -ax * 0.9;
      by = liftY + Math.cos(t * w) * spanY * 0.72;
      tbx = -tax * 0.9;
      tby = -Math.sin(t * w) * spanY * 0.72 * w;
    }

    // Smoothly blend currents so transitions feel like natural wind shifts
    const blend = Math.min(1, dt * 1.8);
    this.currentA.x += (ax - this.currentA.x) * blend;
    this.currentA.y += (ay - this.currentA.y) * blend;
    const lenA = Math.hypot(tax, tay) || 1;
    this.currentA.tx += (tax / lenA - this.currentA.tx) * blend;
    this.currentA.ty += (tay / lenA - this.currentA.ty) * blend;

    this.currentB.x += (bx - this.currentB.x) * blend;
    this.currentB.y += (by - this.currentB.y) * blend;
    const lenB = Math.hypot(tbx, tby) || 1;
    this.currentB.tx += (tbx / lenB - this.currentB.tx) * blend;
    this.currentB.ty += (tby / lenB - this.currentB.ty) * blend;

    this.splitFactor += (targetSplit - this.splitFactor) * Math.min(1, dt * 1.2);
  }

  _updateAutoHawk(dt) {
    if (!this.autoHawkEnabled) return;
    // Wait offscreen while another hawk is already mid-dive
    if (this.hawks.length > 0) return;

    this.nextAutoHawkIn -= dt;
    if (this.nextAutoHawkIn <= 0) {
      this.triggerHawkDive();
      this.nextAutoHawkIn = 7.5 + Math.random() * 5.5;
    }
  }

  _buildGrid() {
    this.gridHead.fill(-1);
    const halfX = GRID_DIM_X * 0.5;
    const halfY = GRID_DIM_Y * 0.5;
    const invCell = 1 / CELL_SIZE;

    for (let i = 0; i < this.count; i++) {
      let cx = Math.floor(this.x[i] * invCell + halfX);
      let cy = Math.floor(this.y[i] * invCell + halfY);
      if (cx < 0) cx = 0;
      else if (cx >= GRID_DIM_X) cx = GRID_DIM_X - 1;
      if (cy < 0) cy = 0;
      else if (cy >= GRID_DIM_Y) cy = GRID_DIM_Y - 1;

      const cell = cy * GRID_DIM_X + cx;
      this.gridNext[i] = this.gridHead[cell];
      this.gridHead[cell] = i;
    }
  }

  step(dt) {
    const safeDt = Math.min(dt, 0.033);
    this.time += safeDt;

    this._updateChoreography(safeDt);
    this._updateAutoHawk(safeDt);

    // Age swipe impulses
    for (let s = this.swipes.length - 1; s >= 0; s--) {
      this.swipes[s].age += safeDt;
      if (this.swipes[s].age >= this.swipes[s].maxAge) {
        this.swipes.splice(s, 1);
      }
    }

    // Advance on-demand diving hawks
    for (let hIdx = this.hawks.length - 1; hIdx >= 0; hIdx--) {
      const hawk = this.hawks[hIdx];
      hawk.age += safeDt;

      const turn = hawk.curve * safeDt;
      const cosT = Math.cos(turn);
      const sinT = Math.sin(turn);
      const nvx = hawk.vx * cosT - hawk.vy * sinT;
      const nvy = hawk.vx * sinT + hawk.vy * cosT;
      hawk.vx = nvx;
      hawk.vy = nvy;

      hawk.x += hawk.vx * safeDt;
      hawk.y += hawk.vy * safeDt;

      hawk.trail.push({ x: hawk.x, y: hawk.y, age: 0 });
      for (let tIdx = hawk.trail.length - 1; tIdx >= 0; tIdx--) {
        hawk.trail[tIdx].age += safeDt;
        if (hawk.trail[tIdx].age > 0.34) {
          hawk.trail.splice(tIdx, 1);
        }
      }

      if (hawk.age >= hawk.maxAge) {
        this.hawks.splice(hIdx, 1);
      }
    }

    this.swipeEnergy = Math.max(0, this.swipeEnergy - safeDt * 1.4);

    // Smooth thermal strength
    const targetThermal = this.thermal.active ? 1 : 0;
    this.thermal.strength += (targetThermal - this.thermal.strength) * Math.min(1, safeDt * 5.5);

    this._buildGrid();

    const n = this.count;
    const k = Math.max(3, Math.min(MAX_K, this.kNeighbors));
    const sepDist = 26;
    const sepDistSq = sepDist * sepDist;
    const crossSepDist = 54; // Inter-species avoidance radius for clean dual-flock braiding
    const crossSepDistSq = crossSepDist * crossSepDist;

    const halfX = GRID_DIM_X * 0.5;
    const halfY = GRID_DIM_Y * 0.5;
    const invCell = 1 / CELL_SIZE;

    const boundX = this.width * 0.45;
    const boundTop = -this.height * 0.43;
    const boundBottom = this.height * 0.27;

    const topIdx = this._topIdx;
    const topDistSq = this._topDistSq;

    const t = this.time;
    const gustX = Math.sin(t * 0.45) * 28 * this.windBias;
    const gustY = Math.cos(t * 0.31) * 12 * this.windBias;

    // Collect all active diving hawks for this frame
    const activeHawks = this.hawks;

    for (let i = 0; i < n; i++) {
      const xi = this.x[i];
      const yi = this.y[i];
      const vxi = this.vx[i];
      const vyi = this.vy[i];
      const spI = this.species[i];

      let cx = Math.floor(xi * invCell + halfX);
      let cy = Math.floor(yi * invCell + halfY);
      if (cx < 0) cx = 0;
      else if (cx >= GRID_DIM_X) cx = GRID_DIM_X - 1;
      if (cy < 0) cy = 0;
      else if (cy >= GRID_DIM_Y) cy = GRID_DIM_Y - 1;

      // Topological k-nearest SAME-SPECIES search + inter-species braiding avoidance
      let found = 0;
      let maxSlot = 0;
      let maxDistSq = 0;
      let crossX = 0, crossY = 0;

      for (let radius = 1; radius <= 2; radius++) {
        const minX = Math.max(0, cx - radius);
        const maxX = Math.min(GRID_DIM_X - 1, cx + radius);
        const minY = Math.max(0, cy - radius);
        const maxY = Math.min(GRID_DIM_Y - 1, cy + radius);

        for (let gy = minY; gy <= maxY; gy++) {
          const yOff = gy * GRID_DIM_X;
          for (let gx = minX; gx <= maxX; gx++) {
            if (radius === 2 && Math.abs(gx - cx) <= 1 && Math.abs(gy - cy) <= 1) {
              continue;
            }
            let j = this.gridHead[yOff + gx];
            while (j !== -1) {
              if (j !== i) {
                const dx = this.x[j] - xi;
                const dy = this.y[j] - yi;
                const dSq = dx * dx + dy * dy;

                if (this.species[j] === spI) {
                  // Same species: candidate for topological k-nearest neighbors
                  if (found < k) {
                    topIdx[found] = j;
                    topDistSq[found] = dSq;
                    if (dSq > maxDistSq) {
                      maxDistSq = dSq;
                      maxSlot = found;
                    }
                    found++;
                  } else if (dSq < maxDistSq) {
                    topIdx[maxSlot] = j;
                    topDistSq[maxSlot] = dSq;
                    maxDistSq = topDistSq[0];
                    maxSlot = 0;
                    for (let m = 1; m < k; m++) {
                      if (topDistSq[m] > maxDistSq) {
                        maxDistSq = topDistSq[m];
                        maxSlot = m;
                      }
                    }
                  }
                } else if (dSq < crossSepDistSq && dSq > 0.0001) {
                  // Other species: smooth braiding avoidance + slight lateral slip
                  const dist = Math.sqrt(dSq);
                  const push = (crossSepDist - dist) / crossSepDist;
                  const f = (push * push) / dist;
                  crossX -= dx * f;
                  crossY -= dy * f;
                }
              }
              j = this.gridNext[j];
            }
          }
        }
        if (found >= k) break;
      }

      // Accumulate biological flocking forces from the k topological neighbors
      let alignX = 0, alignY = 0;
      let cohX = 0, cohY = 0;
      let sepX = 0, sepY = 0;
      let neighborAlertMax = 0;

      if (found > 0) {
        const invFound = 1 / found;
        for (let m = 0; m < found; m++) {
          const j = topIdx[m];
          const dSq = topDistSq[m];

          alignX += this.vx[j];
          alignY += this.vy[j];

          cohX += this.x[j];
          cohY += this.y[j];

          if (this.alert[j] > neighborAlertMax) {
            neighborAlertMax = this.alert[j];
          }

          if (dSq < sepDistSq && dSq > 0.0001) {
            const dist = Math.sqrt(dSq);
            const push = (sepDist - dist) / sepDist;
            const factor = (push * push) / dist;
            sepX -= (this.x[j] - xi) * factor;
            sepY -= (this.y[j] - yi) * factor;
          }
        }

        alignX = alignX * invFound - vxi;
        alignY = alignY * invFound - vyi;

        cohX = cohX * invFound - xi;
        cohY = cohY * invFound - yi;
      }

      // Propagate turn-wave alert across topological neighbors
      const propagated = Math.max(this.alert[i] * Math.exp(-safeDt * 2.5), neighborAlertMax * 0.9);
      this.nextAlert[i] = propagated > 0.02 ? propagated : 0;

      const alertBoost = 1 + propagated * 1.45;
      let fx =
        alignX * 1.68 * alertBoost +
        cohX * 0.9 * this.cohesionScale +
        sepX * 330 +
        crossX * 420;
      let fy =
        alignY * 1.68 * alertBoost +
        cohY * 0.9 * this.cohesionScale +
        sepY * 330 +
        crossY * 420;

      // Dynamic Ribbon Choreography: follow moving sky-current position + tangent flow
      // In dual-flock mode, species 0 follows A and species 1 follows B.
      // In single-flock mode, splitFactor gently splits half the flock onto B during splitCross!
      const useB = this.dualFlock ? spI === 1 : (i & 1) === 1 && this.splitFactor > 0.35;
      const cur = useB ? this.currentB : this.currentA;

      fx += (cur.x - xi) * 0.27 + cur.tx * 78 + gustX;
      fy += (cur.y - yi) * 0.31 + cur.ty * 78 + gustY;

      // Subtle organic per-bird curl prevents rigid circular loops
      const wAngle = this.wanderSeed[i] + t * 0.85;
      fx += Math.cos(wAngle) * 22;
      fy += Math.sin(wAngle) * 22;

      // Soft aerodynamic sky boundaries
      if (xi < -boundX) fx += (-boundX - xi) * 2.8;
      else if (xi > boundX) fx += (boundX - xi) * 2.8;

      if (yi < boundTop) fy += (boundTop - yi) * 3.2;
      else if (yi > boundBottom) fy += (boundBottom - yi) * 3.7;

      // User Click-and-Drag Swipes
      for (let s = 0; s < this.swipes.length; s++) {
        const sw = this.swipes[s];
        const dx = xi - sw.x;
        const dy = yi - sw.y;
        const distSq2D = dx * dx + dy * dy;
        const influenceR = 175;
        if (distSq2D < influenceR * influenceR) {
          const dist = Math.sqrt(distSq2D) + 1;
          const life = 1 - sw.age / sw.maxAge;
          const falloff = (1 - dist / influenceR) * life;
          const power = (580 + sw.speed * 0.42) * falloff;

          fx += (dx / dist) * power + sw.vx * 0.14 * falloff;
          fy += (dy / dist) * power + sw.vy * 0.14 * falloff;

          if (falloff > 0.22) {
            this.nextAlert[i] = Math.min(1, Math.max(this.nextAlert[i], 0.95));
          }
        }
      }

      // Diving Hawks (both Auto-Hawk offscreen strikes and manual H dives)
      for (let hIdx = 0; hIdx < activeHawks.length; hIdx++) {
        const hawk = activeHawks[hIdx];
        const dx = xi - hawk.x;
        const dy = yi - hawk.y;
        const distSq2D = dx * dx + dy * dy;
        const fearR = 210;
        if (distSq2D < fearR * fearR) {
          const dist = Math.sqrt(distSq2D) + 1;
          const falloff = 1 - dist / fearR;
          const power = (1080 + hawk.speed * 0.45) * falloff * falloff;

          fx += (dx / dist) * power + hawk.vx * 0.1 * falloff;
          fy += (dy / dist) * power + hawk.vy * 0.1 * falloff;

          if (falloff > 0.16) {
            this.nextAlert[i] = Math.min(1, Math.max(this.nextAlert[i], 0.98));
          }
        }
      }

      // Press & Hold -> Rising Warm Thermal
      if (this.thermal.strength > 0.02) {
        const dx = this.thermal.x - xi;
        const dy = this.thermal.y - yi;
        const distSq2D = dx * dx + dy * dy;
        const thermalR = 340;
        if (distSq2D < thermalR * thermalR) {
          const dist = Math.sqrt(distSq2D) + 1;
          const falloff = (1 - dist / thermalR) * this.thermal.strength;

          const orbitErr = (dist - 95) / 95;
          const radial = Math.max(-1.2, Math.min(1.4, orbitErr)) * 240 * falloff;
          const swirl = 265 * falloff;

          fx += (dx / dist) * radial + (-dy / dist) * swirl;
          fy += (dy / dist) * radial * 0.55 + (dx / dist) * swirl * 0.35 - 165 * falloff;
        }
      }

      this.ax[i] = fx;
      this.ay[i] = fy;
    }

    // Integrate velocities, positions, wing-beats, banking & shimmer glints
    let activeCount = 0;
    let speedSum = 0;

    for (let i = 0; i < n; i++) {
      this.alert[i] = this.nextAlert[i];

      const prevVx = this.vx[i];
      const prevVy = this.vy[i];
      const prevSpeed = Math.hypot(prevVx, prevVy) || 1;

      let vx = prevVx + this.ax[i] * safeDt;
      let vy = prevVy + this.ay[i] * safeDt;

      const minSpeed = 132;
      const maxSpeed = 260 + this.alert[i] * 120;
      let speed = Math.hypot(vx, vy);
      if (speed < minSpeed && speed > 0.001) {
        const s = minSpeed / speed;
        vx *= s;
        vy *= s;
        speed = minSpeed;
      } else if (speed > maxSpeed) {
        const s = maxSpeed / speed;
        vx *= s;
        vy *= s;
        speed = maxSpeed;
      }

      this.vx[i] = vx;
      this.vy[i] = vy;

      this.x[i] += vx * safeDt;
      this.y[i] += vy * safeDt;

      // Instantaneous angular turn rate for banking & iridescent wing-glint
      const dot = (prevVx * vx + prevVy * vy) / (prevSpeed * speed);
      const clampedDot = dot > 1 ? 1 : dot < -1 ? -1 : dot;
      const turnAngle = Math.acos(clampedDot);
      const turnRate = turnAngle / safeDt;

      const cross2D = (prevVx * vy - prevVy * vx) / (prevSpeed * speed);
      const targetBank = Math.max(-1, Math.min(1, cross2D * 14));
      this.bank[i] += (targetBank - this.bank[i]) * Math.min(1, safeDt * 9);

      const rawGlint = Math.max(0, (turnRate - 1.35) * 0.42 + this.alert[i] * 0.25);
      if (rawGlint > this.glint[i]) {
        this.glint[i] = Math.min(1, this.glint[i] + (rawGlint - this.glint[i]) * Math.min(1, safeDt * 18));
      } else {
        this.glint[i] *= Math.exp(-safeDt * 3.8);
      }

      const isDiving = vy > 58;
      const isSharpBank = Math.abs(this.bank[i]) > 0.46;
      const targetGlide = isDiving || isSharpBank ? 1 : 0;
      this.glide[i] += (targetGlide - this.glide[i]) * Math.min(1, safeDt * 7.5);

      const climbBoost = vy < -25 ? 1.25 : 1.0;
      const flapRate = this.wingFreq[i] * climbBoost * (1 + this.alert[i] * 0.35);
      this.wingPhase[i] += flapRate * safeDt * (1 - this.glide[i] * 0.85);

      if (this.glint[i] > 0.12 || this.alert[i] > 0.15) {
        activeCount++;
      }
      speedSum += speed;
    }

    this.nearDensity = activeCount / Math.max(1, n);
    this.avgSpeed = speedSum / Math.max(1, n);
  }
}
