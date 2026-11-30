import { initShell, fitCanvas, createStepBudget, createFrameClock } from '../shared/demo-shell.js';
import { NCAEngine } from '../shared/nca-engine.js';

const canvas = document.getElementById('sim');
const errorBanner = document.getElementById('error-banner');
const modelChipsEl = document.getElementById('model-chips');
const viewChipsEl = document.getElementById('view-chips');
const toolDock = document.getElementById('tool-dock');

const chkMorph = document.getElementById('chk-morph');
const chkSpin = document.getElementById('chk-spin');
const sliderAngle = document.getElementById('slider-angle');
const valAngle = document.getElementById('val-angle');
const sliderBrush = document.getElementById('slider-brush');
const valBrush = document.getElementById('val-brush');
const sliderSpeed = document.getElementById('slider-speed');
const valSpeed = document.getElementById('val-speed');
const splitWrap = document.getElementById('split-wrap');
const sliderSplit = document.getElementById('slider-split');
const valSplit = document.getElementById('val-split');

const btnColony = document.getElementById('btn-colony');
const btnClearWalls = document.getElementById('btn-clear-walls');
const graftSep = document.getElementById('graft-sep');
const graftStatus = document.getElementById('graft-status');
const btnRescoop = document.getElementById('btn-rescoop');

const microscopeEl = document.getElementById('microscope');
const microCoordEl = document.getElementById('micro-coord');
const micro3x3El = document.getElementById('micro-3x3');
const chBarsEl = document.getElementById('ch-bars');

const GRID = 144;
let engine;
let models = [];
let activeSlug = 'gecko';
const modelCache = new Map();

let activeTool = 'slice'; // slice | seed | graft | wall | inspect
let brushRadius = 9;
let stepsPerFrame = 2;
let dragging = false;
let lastInspectMs = 0;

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
  if (engine) engine.computeViewport(Math.min(window.innerWidth, window.innerHeight) * 0.055);
}

function setupMicroscopeDOM() {
  micro3x3El.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('span');
    if (i === 4) cell.className = 'center';
    micro3x3El.appendChild(cell);
  }
  chBarsEl.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const col = document.createElement('div');
    col.className = 'ch-col';
    const bar = document.createElement('div');
    bar.className = 'ch-bar';
    col.appendChild(bar);
    chBarsEl.appendChild(col);
  }
}

function updateMicroscope(gx, gy) {
  if (!engine) return;
  const info = engine.inspectCell(gx, gy);
  microCoordEl.textContent = `(${info.x}, ${info.y})`;

  const cells = micro3x3El.children;
  for (let i = 0; i < 9; i++) {
    const a = Math.max(0, Math.min(1, info.alphas3x3[i]));
    cells[i].style.background = `rgba(99, 245, 208, ${(0.06 + a * 0.92).toFixed(2)})`;
  }

  const cols = chBarsEl.children;
  for (let i = 0; i < 16; i++) {
    const v = Math.max(-2, Math.min(2, info.channels[i]));
    const pct = Math.min(50, Math.abs(v) * 25);
    const bar = cols[i].firstChild;
    if (v >= 0) {
      bar.style.bottom = '50%';
      bar.style.top = 'auto';
    } else {
      bar.style.top = '50%';
      bar.style.bottom = 'auto';
    }
    bar.style.height = `${Math.max(2, pct)}%`;
    if (i === 0) bar.style.background = '#f87171';
    else if (i === 1) bar.style.background = '#4ade80';
    else if (i === 2) bar.style.background = '#60a5fa';
    else if (i === 3) bar.style.background = '#f8fafc';
    else bar.style.background = v >= 0 ? '#63f5d0' : '#ff70a6';
  }
}

function setTool(tool) {
  activeTool = tool;
  toolDock.querySelectorAll('.tool-btn[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === tool);
  });

  const isGraft = tool === 'graft';
  graftSep.hidden = !isGraft;
  graftStatus.hidden = !isGraft;
  btnRescoop.hidden = !(isGraft && engine && engine.graft);

  microscopeEl.hidden = tool !== 'inspect';
  canvas.style.cursor = tool === 'inspect' ? 'help' : 'crosshair';
}

function updateGraftUI() {
  if (!engine || !engine.graft) {
    graftStatus.textContent = 'Click organism to scoop';
    btnRescoop.hidden = true;
  } else {
    graftStatus.textContent = `Graft: ${engine.graft.aliveCount} cells — click to paste`;
    btnRescoop.hidden = activeTool !== 'graft';
  }
}

async function selectModel(slug, forceSeed = false) {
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

  document.documentElement.style.setProperty('--accent', data.accent || '#63f5d0');
  engine.loadWeights(data);
  if (forceSeed || !chkMorph.checked) {
    engine.seedCenter();
  }
  updateMeta(data);
}

function updateMeta(data) {
  const label = data ? data.label : activeSlug;
  const deg = Math.round(((engine.angle * 180) / Math.PI + 360) % 360);
  shell.setMeta(`${label} · 144×144 dish · ${deg}° · step ${engine.stepCount}`);
}

function plantColony() {
  if (!engine) return;
  engine.clear();
  engine.plantSeed(GRID * 0.28, GRID * 0.34);
  engine.plantSeed(GRID * 0.72, GRID * 0.36);
  engine.plantSeed(GRID * 0.50, GRID * 0.70);
}

function handlePointer(e, isDown) {
  if (!engine) return;
  const pt = engine.clientToGrid(e.clientX, e.clientY);
  if (!pt.inside) return;

  if (activeTool === 'slice') {
    engine.eraseCircle(pt.gx, pt.gy, brushRadius);
  } else if (activeTool === 'seed') {
    if (isDown) engine.plantSeed(pt.gx, pt.gy);
  } else if (activeTool === 'wall') {
    engine.paintWall(pt.gx, pt.gy, Math.max(2, brushRadius * 0.45), e.shiftKey ? 0 : 1);
  } else if (activeTool === 'graft') {
    if (!isDown) return;
    if (!engine.graft || e.shiftKey) {
      const ok = engine.copyGraft(pt.gx, pt.gy, Math.max(8, Math.min(18, Math.round(brushRadius * 1.25))));
      if (!ok) {
        graftStatus.textContent = 'No living cells there — click on organism';
      } else {
        updateGraftUI();
      }
    } else {
      engine.pasteGraft(pt.gx, pt.gy);
    }
  } else if (activeTool === 'inspect') {
    updateMicroscope(pt.gx, pt.gy);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  handlePointer(e, true);
});
window.addEventListener('pointermove', (e) => {
  if (activeTool === 'inspect') {
    const now = performance.now();
    if (now - lastInspectMs > 60) {
      lastInspectMs = now;
      handlePointer(e, false);
    }
    return;
  }
  if (dragging) handlePointer(e, false);
});
window.addEventListener('pointerup', () => {
  dragging = false;
});

toolDock.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

btnRescoop.addEventListener('click', () => {
  if (engine) engine.graft = null;
  updateGraftUI();
});

viewChipsEl.querySelectorAll('.chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = Number(btn.dataset.view);
    viewChipsEl.querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b === btn));
    if (engine) engine.viewMode = mode;
    splitWrap.hidden = mode !== 2;
  });
});

sliderSplit.addEventListener('input', () => {
  const pct = Number(sliderSplit.value);
  valSplit.textContent = `${pct}%`;
  if (engine) engine.splitX = pct / 100;
});

sliderAngle.addEventListener('input', () => {
  const deg = Number(sliderAngle.value);
  valAngle.textContent = `${deg}°`;
  if (engine) engine.angle = (deg * Math.PI) / 180;
});

sliderBrush.addEventListener('input', () => {
  brushRadius = Number(sliderBrush.value);
  valBrush.textContent = `${brushRadius} px`;
});

sliderSpeed.addEventListener('input', () => {
  stepsPerFrame = Number(sliderSpeed.value);
  valSpeed.textContent = `${stepsPerFrame} steps/f`;
});

btnColony.addEventListener('click', plantColony);
btnClearWalls.addEventListener('click', () => engine && engine.clearWalls());

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.key === '1') setTool('slice');
  else if (e.key === '2') setTool('seed');
  else if (e.key === '3') setTool('graft');
  else if (e.key === '4') setTool('wall');
  else if (e.key === '5') setTool('inspect');
});

async function init() {
  try {
    setupMicroscopeDOM();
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
      btn.addEventListener('click', () => selectModel(m.slug, false));
      modelChipsEl.appendChild(btn);
    }

    const initial = models.find((m) => m.slug === 'butterfly') || models[0];
    if (!initial) throw new Error('No trained NCA models available.');
    await selectModel(initial.slug, true);

    // In capture mode, show a cool 3-seed colony in Split X-Ray view!
    const isCapture = new URLSearchParams(window.location.search).get('capture') === '1';
    if (isCapture) {
      plantColony();
      engine.viewMode = 2;
      engine.splitX = 0.52;
      engine.step(85);
    }

    let frame = 0;
    const consumeSteps = createStepBudget();
    const tickFrame = createFrameClock();
    function loop(now) {
      const dtScale = tickFrame(now);
      const steps = consumeSteps(now, stepsPerFrame);
      if (!shell.isPaused()) {
        if (chkSpin.checked) {
          engine.angle = (engine.angle + 0.008 * dtScale) % (Math.PI * 2);
          const deg = Math.round((engine.angle * 180) / Math.PI);
          sliderAngle.value = String(deg);
          valAngle.textContent = `${deg}°`;
        }
        if (steps > 0) engine.step(steps);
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
