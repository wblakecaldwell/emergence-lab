import { THEMES, THEME_ORDER } from './themes.js';
import { StarlingFlock } from './flock.js';
import { MurmurationRenderer } from './renderer.js';
import { MurmurationAudio } from './audio.js';
import { initGuide } from '../../shared/demo-guide.js';
import { markDemoVisited, mountTourNav } from '../../shared/demo-shell.js';

initGuide('starlings');
if (new URLSearchParams(window.location.search).get('capture') !== '1') {
  markDemoVisited('starlings');
  mountTourNav('starlings');
}

const canvas = document.getElementById('sky');
const metaEl = document.getElementById('flock-meta');
const hintEl = document.getElementById('gesture-hint');

const btnAudio = document.getElementById('btn-audio');
const btnPanel = document.getElementById('btn-panel');
const panel = document.getElementById('control-panel');
const btnAutoHawk = document.getElementById('btn-autohawk');
const btnDualFlock = document.getElementById('btn-dualflock');
const btnGust = document.getElementById('btn-gust');
const btnPause = document.getElementById('btn-pause');

const sliderCount = document.getElementById('slider-count');
const valCount = document.getElementById('val-count');
const sliderNeighbors = document.getElementById('slider-neighbors');
const valNeighbors = document.getElementById('val-neighbors');
const sliderShimmer = document.getElementById('slider-shimmer');
const valShimmer = document.getElementById('val-shimmer');
const sliderCohesion = document.getElementById('slider-cohesion');
const valCohesion = document.getElementById('val-cohesion');

const themeButtons = Array.from(document.querySelectorAll('[data-theme-choice]'));

let currentTheme = THEMES.twilight;
const flock = new StarlingFlock(window.innerWidth, window.innerHeight, 850);
const renderer = new MurmurationRenderer(canvas, currentTheme);
const audio = new MurmurationAudio();

let paused = false;
let hasInteracted = false;

function dismissHint() {
  if (!hasInteracted) {
    hasInteracted = true;
    hintEl.classList.add('hidden');
  }
}

function updateMeta() {
  const modeLabel = flock.dualFlock ? 'dual-flock braid' : `k=${flock.kNeighbors} topological`;
  metaEl.textContent = `${flock.count} starlings · ${modeLabel}`;
}

function applyTheme(themeId) {
  const next = THEMES[themeId];
  if (!next) return;
  currentTheme = next;
  document.documentElement.dataset.theme = themeId;
  flock.windBias = next.windBias;
  renderer.setTheme(next);

  for (const btn of themeButtons) {
    btn.classList.toggle('active', btn.dataset.themeChoice === themeId);
  }
}

// Theme switcher buttons
for (const btn of themeButtons) {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.themeChoice);
  });
}

// Audio toggle
btnAudio.addEventListener('click', () => {
  const isOn = audio.toggle();
  btnAudio.setAttribute('aria-pressed', String(isOn));
});

// Control panel toggle
btnPanel.addEventListener('click', () => {
  const open = panel.hidden;
  panel.hidden = !open;
  btnPanel.setAttribute('aria-expanded', String(open));
});

// Sliders & panel actions
sliderCount.addEventListener('input', () => {
  const count = Number(sliderCount.value);
  valCount.textContent = String(count);
  flock.setCount(count);
  updateMeta();
});

sliderNeighbors.addEventListener('input', () => {
  const k = Number(sliderNeighbors.value);
  valNeighbors.textContent = String(k);
  flock.kNeighbors = k;
  updateMeta();
});

sliderShimmer.addEventListener('input', () => {
  const pct = Number(sliderShimmer.value);
  valShimmer.textContent = `${pct}%`;
  flock.shimmerScale = pct / 100;
});

sliderCohesion.addEventListener('input', () => {
  const pct = Number(sliderCohesion.value);
  flock.cohesionScale = pct / 100;
  valCohesion.textContent = pct < 85 ? 'Loose' : pct > 120 ? 'Tight' : 'Medium';
});

function toggleAutoHawk() {
  const next = !flock.autoHawkEnabled;
  flock.setAutoHawk(next);
  btnAutoHawk.classList.toggle('active', next);
  btnAutoHawk.setAttribute('aria-pressed', String(next));
}

function toggleDualFlock() {
  const next = !flock.dualFlock;
  flock.setDualFlock(next);
  btnDualFlock.classList.toggle('active', next);
  btnDualFlock.setAttribute('aria-pressed', String(next));
  updateMeta();
}

btnAutoHawk.addEventListener('click', toggleAutoHawk);
btnDualFlock.addEventListener('click', toggleDualFlock);

btnGust.addEventListener('click', () => {
  dismissHint();
  flock.triggerHawkDive();
});

btnPause.addEventListener('click', () => {
  paused = !paused;
  btnPause.textContent = paused ? 'Resume' : 'Pause';
});

// Keyboard shortcuts: 1/2/3 themes, Space pause, H hawk dive, A auto-hawk, D dual-flock
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === '1') applyTheme(THEME_ORDER[0]);
  else if (e.key === '2') applyTheme(THEME_ORDER[1]);
  else if (e.key === '3') applyTheme(THEME_ORDER[2]);
  else if (e.key === ' ') {
    e.preventDefault();
    paused = !paused;
    btnPause.textContent = paused ? 'Resume' : 'Pause';
  } else if (e.key.toLowerCase() === 'h') {
    dismissHint();
    flock.triggerHawkDive();
  } else if (e.key.toLowerCase() === 'a') {
    toggleAutoHawk();
  } else if (e.key.toLowerCase() === 'd') {
    toggleDualFlock();
  }
});

// Tactile pointer & touch gestures:
// - Fast swipe (touch drag OR quick mouse sweep) -> Peregrine dive slice
// - Press & hold -> Rising warm thermal updraft
const pointer = {
  down: false,
  id: null,
  lastX: 0,
  lastY: 0,
  lastTime: 0,
  downTime: 0,
  movedDist: 0,
  thermalTimer: null,
};

function clearThermalTimer() {
  if (pointer.thermalTimer) {
    clearTimeout(pointer.thermalTimer);
    pointer.thermalTimer = null;
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!panel.hidden) {
    panel.hidden = true;
    btnPanel.setAttribute('aria-expanded', 'false');
  }
  canvas.setPointerCapture(e.pointerId);
  pointer.down = true;
  pointer.id = e.pointerId;
  pointer.lastX = e.clientX;
  pointer.lastY = e.clientY;
  pointer.lastTime = performance.now();
  pointer.downTime = pointer.lastTime;
  pointer.movedDist = 0;

  clearThermalTimer();
  const startX = e.clientX;
  const startY = e.clientY;
  pointer.thermalTimer = setTimeout(() => {
    if (pointer.down && pointer.movedDist < 28) {
      dismissHint();
      flock.setThermal(true, startX, startY);
    }
  }, 150);
});

canvas.addEventListener('pointermove', (e) => {
  const now = performance.now();
  const dt = Math.max(0.004, (now - pointer.lastTime) / 1000);

  if (pointer.lastTime === 0) {
    pointer.lastX = e.clientX;
    pointer.lastY = e.clientY;
    pointer.lastTime = now;
    return;
  }

  const dx = e.clientX - pointer.lastX;
  const dy = e.clientY - pointer.lastY;
  const dist = Math.hypot(dx, dy);
  const vx = dx / dt;
  const vy = dy / dt;
  const speed = dist / dt;

  pointer.lastX = e.clientX;
  pointer.lastY = e.clientY;
  pointer.lastTime = now;

  if (pointer.down) {
    pointer.movedDist += dist;
    if (flock.thermal.active) {
      if (speed > 420) {
        // Transition from thermal into a fast slice
        flock.setThermal(false, 0, 0);
      } else {
        flock.setThermal(true, e.clientX, e.clientY);
        return;
      }
    }
    if (speed > 170) {
      clearThermalTimer();
      dismissHint();
      flock.addSwipeImpulse(e.clientX, e.clientY, vx, vy);
      renderer.addWakePoint(e.clientX, e.clientY, speed);
    }
  }
});

function endPointer(e) {
  if (pointer.id !== null && e.pointerId !== pointer.id) return;
  clearThermalTimer();
  pointer.down = false;
  pointer.id = null;
  flock.setThermal(false, 0, 0);
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => {
  pointer.lastTime = 0;
});

// Resize handling
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  flock.resize(w, h);
  renderer.resize(w, h);
});

// Main animation loop
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  if (!paused) {
    flock.step(dt);
    audio.update(flock.nearDensity, flock.swipeEnergy, currentTheme.windBias);
  }
  renderer.render(flock, paused ? 0 : dt);
  requestAnimationFrame(loop);
}

applyTheme('twilight');
updateMeta();
requestAnimationFrame(loop);
