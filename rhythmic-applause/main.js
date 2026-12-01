import { initShell, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, scale = 1;
let stageX = 0, stageY = 0, stageR = 0;

let coupling = 1.65;
let freqSpread = 0.35;
let tempoMode = 'sync'; // 'sync' | 'fast'
let soundEnabled = false;

let people = [];
let ripples = [];
let orderR = 0;
let orderPsi = 0;

// Optional Web Audio clap synthesizer (lazy init on user click)
let audioCtx = null;
let noiseBuffer = null;

function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  audioCtx = new AudioCtor();
  const sampleRate = audioCtx.sampleRate;
  const len = Math.floor(sampleRate * 0.055);
  noiseBuffer = audioCtx.createBuffer(1, len, sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
}

function triggerClapSound(clapCount) {
  if (!soundEnabled || !audioCtx || !noiseBuffer || clapCount <= 0) return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1150 + Math.random() * 420;
  filter.Q.value = 1.4;

  const gain = audioCtx.createGain();
  const vol = Math.min(0.28, 0.025 + Math.sqrt(clapCount / 36) * 0.16);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
}

function gaussianRandom() {
  // Box-Muller approximation via sum of 3 uniforms
  return ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 3.2;
}

function buildAuditorium(preservePhases = false) {
  const prevPhases = preservePhases ? people.map((p) => p.phase) : null;
  const prevZ = preservePhases ? people.map((p) => p.z) : null;

  scale = Math.max(0.48, Math.min(1.18, Math.min(W / 920, H / 580)));
  stageX = W * 0.5;
  stageY = -H * 0.10;
  const minR = Math.max(H * 0.28, 120 * scale);
  const maxR = Math.min(H * 0.96, Math.hypot(W * 0.44, H * 0.88));
  stageR = minR * 0.72;

  const numRows = 10;
  const newPeople = [];
  let idx = 0;

  for (let r = 0; r < numRows; r++) {
    const frac = r / (numRows - 1);
    const radius = minR + (maxR - minR) * frac;
    const seatsInRow = Math.round(18 + r * 2.4);
    const maxSpan = Math.min(0.42 * Math.PI, Math.atan2(W * 0.44, radius * 0.82));

    for (let s = 0; s < seatsInRow; s++) {
      const u = seatsInRow > 1 ? s / (seatsInRow - 1) - 0.5 : 0;
      const angle = Math.PI * 0.5 + u * maxSpan * 2;
      const x = stageX + Math.cos(angle) * radius;
      const y = stageY + Math.sin(angle) * radius;
      if (x < 18 || x > W - 18 || y < 38 * scale || y > H - 16) continue;

      const z = prevZ && idx < prevZ.length ? prevZ[idx] : gaussianRandom();
      const phase = prevPhases && idx < prevPhases.length ? prevPhases[idx] : Math.random() * Math.PI * 2;

      newPeople.push({
        x,
        y,
        row: r,
        z,
        phase,
        flash: 0,
        neighbors: [],
      });
      idx++;
    }
  }

  // Precompute local neighbor list (nearest acoustic neighbors)
  const localR2 = (68 * scale) ** 2;
  for (let i = 0; i < newPeople.length; i++) {
    const a = newPeople[i];
    for (let j = i + 1; j < newPeople.length; j++) {
      const b = newPeople[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy <= localR2) {
        a.neighbors.push(j);
        b.neighbors.push(i);
      }
    }
  }

  people = newPeople;
}

function resetWorld() {
  ripples = [];
  buildAuditorium(false);
  // Give a slight initial coherence seed on one side so synchronization blooms quickly
  for (let i = 0; i < people.length; i++) {
    people[i].phase = Math.random() * Math.PI * 2;
    people[i].flash = Math.random() < 0.08 ? 0.6 : 0;
  }
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  buildAuditorium(people.length > 0);
}

function step() {
  const dt = 0.0165;
  const n = people.length;
  if (n === 0) return;

  // Global Kuramoto order parameter R * exp(i * psi)
  let sumCos = 0;
  let sumSin = 0;
  for (let i = 0; i < n; i++) {
    sumCos += Math.cos(people[i].phase);
    sumSin += Math.sin(people[i].phase);
  }
  orderR = Math.hypot(sumCos, sumSin) / n;
  orderPsi = Math.atan2(sumSin, sumCos);

  // Néda et al. (2000): Period-doubled slower clapping has much narrower dispersion,
  // crossing below the Kuramoto critical threshold; fast clapping has 2x frequency & ~3.2x wider dispersion!
  const isSync = tempoMode === 'sync';
  const baseOmega = isSync ? Math.PI * 2 * 1.45 : Math.PI * 2 * 2.85;
  const dispersion = isSync ? freqSpread * 1.35 : freqSpread * 4.4;
  const kGlobal = coupling * 0.68;
  const kLocal = coupling * 0.42;

  let clapsThisStep = 0;
  const nextPhases = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = people[i];
    const omega = Math.max(2.0, baseOmega + p.z * dispersion);

    // Local neighbor coupling
    let localPull = 0;
    const nbrs = p.neighbors;
    if (nbrs.length > 0) {
      for (let k = 0; k < nbrs.length; k++) {
        localPull += Math.sin(people[nbrs[k]].phase - p.phase);
      }
      localPull /= nbrs.length;
    }

    const globalPull = orderR * Math.sin(orderPsi - p.phase);
    const dTheta = omega + kGlobal * globalPull + kLocal * localPull;

    let np = p.phase + dTheta * dt;
    p.flash *= 0.86;

    if (np >= Math.PI * 2) {
      np -= Math.PI * 2;
      p.flash = 1.0;
      clapsThisStep++;
      if (ripples.length < 180) {
        ripples.push({
          x: p.x,
          y: p.y,
          r: 3 * scale,
          maxR: (26 + orderR * 36) * scale,
          alpha: 0.42 + orderR * 0.35,
        });
      }
    }
    nextPhases[i] = np;
  }

  for (let i = 0; i < n; i++) {
    people[i].phase = nextPhases[i];
  }

  if (clapsThisStep > 0) {
    triggerClapSound(clapsThisStep);
  }

  // Expand and fade acoustic ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += (1.65 + orderR * 0.9) * scale;
    rp.alpha *= 0.91;
    if (rp.r >= rp.maxR || rp.alpha < 0.02) {
      ripples.splice(i, 1);
    }
  }
}

function drawPhaseIndicator() {
  if (W < 340 || H < 220) return;
  const r = Math.max(24, Math.min(36, Math.min(W, H) * 0.068));
  const ix = 22 + r;
  const iy = H - 22 - r;

  ctx.save();
  // Translucent dark dial
  ctx.fillStyle = 'rgba(12, 14, 24, 0.68)';
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ix, iy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sample phase dots around the rim
  const stride = Math.max(1, Math.floor(people.length / 48));
  ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
  for (let i = 0; i < people.length; i += stride) {
    const a = people[i].phase - Math.PI * 0.5;
    const dx = ix + Math.cos(a) * (r - 4);
    const dy = iy + Math.sin(a) * (r - 4);
    ctx.beginPath();
    ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kuramoto resultant vector
  const vecA = orderPsi - Math.PI * 0.5;
  const vx = ix + Math.cos(vecA) * (r - 5) * orderR;
  const vy = iy + Math.sin(vecA) * (r - 5) * orderR;
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ix, iy);
  ctx.lineTo(vx, vy);
  ctx.stroke();

  ctx.fillStyle = '#fdf2f8';
  ctx.beginPath();
  ctx.arc(vx, vy, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Readout label to the right of dial
  ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Inter", sans-serif';
  ctx.fillStyle = 'rgba(246, 248, 252, 0.88)';
  ctx.fillText(`SYNC ${Math.round(orderR * 100)}%`, ix + r + 10, iy - 2);
  ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "Inter", sans-serif';
  ctx.fillStyle = 'rgba(214, 222, 238, 0.58)';
  ctx.fillText(tempoMode === 'sync' ? 'Period-doubled' : 'Fast thunder', ix + r + 10, iy + 12);
  ctx.restore();
}

function draw() {
  // Deep concert hall velvet darkness
  const bg = ctx.createRadialGradient(stageX, stageY + stageR * 0.5, 10, stageX, H * 0.5, Math.max(W, H) * 0.9);
  bg.addColorStop(0, '#1e1226');
  bg.addColorStop(0.32, '#110d1b');
  bg.addColorStop(1, '#070811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Softly lit curved stage apron at the top
  const stageGlow = ctx.createRadialGradient(stageX, stageY, stageR * 0.3, stageX, stageY, stageR * 1.45);
  stageGlow.addColorStop(0, 'rgba(251, 191, 136, 0.24)');
  stageGlow.addColorStop(0.58, 'rgba(244, 114, 182, 0.12)');
  stageGlow.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = stageGlow;
  ctx.beginPath();
  ctx.arc(stageX, stageY, stageR * 1.45, 0, Math.PI);
  ctx.fill();

  // Stage rim arc
  ctx.strokeStyle = 'rgba(253, 213, 177, 0.35)';
  ctx.lineWidth = Math.max(1.5, 2.2 * scale);
  ctx.beginPath();
  ctx.arc(stageX, stageY, stageR, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();

  // Acoustic ripples
  ctx.lineWidth = Math.max(1, 1.3 * scale);
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    ctx.strokeStyle = `rgba(244, 114, 182, ${rp.alpha * 0.58})`;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Audience members
  const baseR = Math.max(2.6, 4.2 * scale);
  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    const f = p.flash;

    if (f > 0.05) {
      const glowR = baseR * (2.4 + f * 3.4);
      const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, glowR);
      g.addColorStop(0, `rgba(255, 240, 248, ${f * 0.92})`);
      g.addColorStop(0.4, `rgba(244, 114, 182, ${f * 0.55})`);
      g.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle phase-tinted seat dot
    const phaseBright = 0.5 + 0.5 * Math.cos(p.phase);
    if (f > 0.25) {
      ctx.fillStyle = '#fdf2f8';
    } else {
      ctx.fillStyle = `rgba(${Math.round(115 + 75 * phaseBright)}, ${Math.round(88 + 30 * phaseBright)}, ${Math.round(145 + 35 * phaseBright)}, ${0.42 + phaseBright * 0.25})`;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, baseR * (0.85 + f * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }

  drawPhaseIndicator();
}

// Interaction: click/drag to synchronize a local cluster of clappers
let dragging = false;
function syncClusterAt(e) {
  const x = e.clientX, y = e.clientY;
  const r2 = (82 * scale) ** 2;
  let hit = 0;
  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy <= r2) {
      p.phase = 0.02;
      p.flash = 1.0;
      hit++;
    }
  }
  if (hit > 0) {
    ripples.push({ x, y, r: 6 * scale, maxR: 75 * scale, alpha: 0.7 });
    triggerClapSound(hit);
  }
}

canvas.addEventListener('pointerdown', (e) => { dragging = true; syncClusterAt(e); });
window.addEventListener('pointermove', (e) => { if (dragging && Math.random() < 0.35) syncClusterAt(e); });
window.addEventListener('pointerup', () => { dragging = false; });

// Controls
document.getElementById('sl-coupling').addEventListener('input', (e) => {
  coupling = Number(e.target.value);
  document.getElementById('val-coupling').textContent = coupling.toFixed(2);
});

document.getElementById('sl-spread').addEventListener('input', (e) => {
  freqSpread = Number(e.target.value);
  document.getElementById('val-spread').textContent = freqSpread.toFixed(2);
});

const modeSync = document.getElementById('mode-sync');
const modeFast = document.getElementById('mode-fast');
modeSync.addEventListener('click', () => {
  tempoMode = 'sync';
  modeSync.classList.add('active');
  modeFast.classList.remove('active');
});
modeFast.addEventListener('click', () => {
  tempoMode = 'fast';
  modeFast.classList.add('active');
  modeSync.classList.remove('active');
});

const chipSound = document.getElementById('chip-sound');
chipSound.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) ensureAudio();
  chipSound.classList.toggle('active', soundEnabled);
  chipSound.textContent = soundEnabled ? 'Sound: On' : 'Sound: Off';
});

const shell = initShell({ onReset: resetWorld });
window.addEventListener('resize', resize);
resize();

let frame = 0;
const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) step();
    if (++frame % 12 === 0) {
      const pct = Math.round(orderR * 100);
      shell.setMeta(`${people.length} audience · ${pct}% in sync · ${tempoMode === 'sync' ? 'rhythmic tempo' : 'fast enthusiasm'}`);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
