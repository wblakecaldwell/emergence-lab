import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';
import { NCAEngine } from '../shared/nca-engine.js';

const canvas = document.getElementById('sim');
const errorBanner = document.getElementById('error-banner');
const modelChipsEl = document.getElementById('model-chips');
const sliderBrush = document.getElementById('slider-brush');
const valBrush = document.getElementById('val-brush');
const sliderSpeed = document.getElementById('slider-speed');
const valSpeed = document.getElementById('val-speed');

const GRID = 72;
let engine;
let models = [];
let activeSlug = 'gecko';
const modelCache = new Map();

let brushRadius = 7;
let stepsPerFrame = 2;
let dragging = false;

const shell = initShell({
  onReset: () => {
    if (engine) engine.seedCenter();
  },
});

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.style.display = 'flex';
}

function resize() {
  fitCanvas(canvas, 2);
  if (engine) engine.computeViewport(Math.min(window.innerWidth, window.innerHeight) * 0.08);
}

async function selectModel(slug) {
  activeSlug = slug;
  modelChipsEl.querySelectorAll('.chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.slug === slug);
  });

  let data = modelCache.get(slug);
  if (!data) {
    const res = await fetch(`../shared/nca-models/${slug}.json`);
    if (!res.ok) throw new Error(`Could not load model ${slug}`);
    data = await res.json();
    modelCache.set(slug, data);
  }

  document.documentElement.style.setProperty('--accent', data.accent || '#7cf3a0');
  engine.loadWeights(data);
  engine.seedCenter();
  updateMeta(data);
}

function updateMeta(data) {
  const label = data ? data.label : activeSlug;
  shell.setMeta(`${label} · 72×72 grid · 16 ch · 8,320 weights · step ${engine ? engine.stepCount : 0}`);
}

function applyErase(e) {
  if (!engine) return;
  const pt = engine.clientToGrid(e.clientX, e.clientY);
  if (pt.inside) {
    engine.eraseCircle(pt.gx, pt.gy, brushRadius);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  applyErase(e);
});
window.addEventListener('pointermove', (e) => {
  if (dragging) applyErase(e);
});
window.addEventListener('pointerup', () => {
  dragging = false;
});

sliderBrush.addEventListener('input', () => {
  brushRadius = Number(sliderBrush.value);
  valBrush.textContent = `${brushRadius} px`;
});

sliderSpeed.addEventListener('input', () => {
  stepsPerFrame = Number(sliderSpeed.value);
  valSpeed.textContent = `${stepsPerFrame} steps/f`;
});

async function init() {
  try {
    engine = new NCAEngine(canvas, GRID, GRID);
    window.addEventListener('resize', resize);
    resize();

    const res = await fetch('../shared/nca-models/manifest.json');
    if (!res.ok) throw new Error('Model manifest not found.');
    models = await res.json();

    modelChipsEl.innerHTML = '';
    for (const m of models) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.slug = m.slug;
      btn.innerHTML = `<span class="model-dot" style="background:${m.accent}"></span>${m.label}`;
      btn.addEventListener('click', () => selectModel(m.slug));
      modelChipsEl.appendChild(btn);
    }

    const initial = models.find((m) => m.slug === 'gecko') || models[0];
    if (!initial) throw new Error('No trained NCA models available.');
    await selectModel(initial.slug);

    // Pre-step slightly in capture mode so preview thumbnail shows a grown creature
    const isCapture = new URLSearchParams(window.location.search).get('capture') === '1';
    if (isCapture) {
      engine.step(75);
    }

    let frame = 0;
    const consumeSteps = createStepBudget();
    function loop(now) {
      const steps = consumeSteps(now, stepsPerFrame);
      if (!shell.isPaused() && steps > 0) {
        engine.step(steps);
      }
      engine.render();
      if (++frame % 12 === 0) {
        updateMeta(modelCache.get(activeSlug));
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  } catch (err) {
    console.error(err);
    showError(err.message || String(err));
  }
}

init();
