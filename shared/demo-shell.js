/**
 * Shared lightweight shell utilities for emergence demos.
 * Handles capture mode (?capture=1), control panel toggle, pause/reset, collapsible guide, and canvas sizing.
 */

import { initGuide, detectDemoSlug } from './demo-guide.js';
import { DEMOS } from './catalog.js';

export { initGuide };

const VISITED_KEY = 'emergence_visited_v1';

const WING_ORDER = [
  'Swarms & Biology',
  'Growth & Morphogenesis',
  'Artificial Life',
  'Crowds & Society',
  'Physics & Criticality',
];

function getWingOrderedDemos() {
  const ordered = [];
  for (const wing of WING_ORDER) {
    for (const d of DEMOS) {
      if (d.category === wing) ordered.push(d);
    }
  }
  for (const d of DEMOS) {
    if (!ordered.includes(d)) ordered.push(d);
  }
  return ordered;
}

function getVisitedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(VISITED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function markDemoVisited(slug) {
  if (!slug) return;
  try {
    const visited = getVisitedSet();
    visited.add(slug);
    localStorage.setItem(VISITED_KEY, JSON.stringify([...visited]));
  } catch {
    // Ignore storage errors in private/restricted contexts
  }
}

export function mountTourNav(slug) {
  if (!slug) return;
  const ordered = getWingOrderedDemos();
  const idx = ordered.findIndex((d) => d.slug === slug);
  if (idx === -1) return;

  const actions = document.querySelector('.top-actions');
  if (!actions || actions.querySelector('.tour-nav')) return;

  const cur = ordered[idx];
  const prev = ordered[(idx - 1 + ordered.length) % ordered.length];
  const next = ordered[(idx + 1) % ordered.length];

  const sameNextWing = next.category === cur.category;
  const nextTitle = sameNextWing
    ? `Next in ${cur.category}: ${next.title}`
    : `Next wing (${next.category}): ${next.title}`;
  const prevTitle = prev.category === cur.category
    ? `Previous in ${cur.category}: ${prev.title}`
    : `Previous wing (${prev.category}): ${prev.title}`;

  const nav = document.createElement('div');
  nav.className = 'tour-nav';
  nav.innerHTML = `
    <a class="tour-btn" href="../${prev.slug}/index.html" title="${prevTitle}" aria-label="${prevTitle}">&larr;</a>
    <button class="tour-btn is-surprise" type="button" title="Surprise me — random unvisited simulation" aria-label="Surprise me with a random unvisited simulation">&#127922;</button>
    <a class="tour-btn" href="../${next.slug}/index.html" title="${nextTitle}" aria-label="${nextTitle}">Next &rarr;</a>
  `;

  nav.querySelector('.is-surprise').addEventListener('click', () => {
    const visited = getVisitedSet();
    visited.add(slug);
    const unvisited = ordered.filter((d) => !visited.has(d.slug));
    const pool = unvisited.length ? unvisited : ordered.filter((d) => d.slug !== slug);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      markDemoVisited(pick.slug);
      window.location.href = `../${pick.slug}/index.html`;
    }
  });

  actions.prepend(nav);
}

export function initCaptureMode() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('capture') === '1') {
    document.documentElement.classList.add('capture-mode');
    return true;
  }
  return false;
}

export function initShell({
  onPauseToggle,
  onReset,
  hintTimeoutMs = 6500,
  slug,
} = {}) {
  const isCapture = initCaptureMode();
  const resolvedSlug = slug || detectDemoSlug();
  const guide = isCapture ? null : initGuide(resolvedSlug);
  if (!isCapture && resolvedSlug) {
    markDemoVisited(resolvedSlug);
    mountTourNav(resolvedSlug);
  }

  const btnPanel = document.getElementById('btn-panel');
  const panel = document.getElementById('control-panel');
  const btnPause = document.getElementById('btn-pause');
  const btnReset = document.getElementById('btn-reset');
  const hint = document.getElementById('gesture-hint');

  let paused = false;

  if (btnPanel && panel) {
    btnPanel.addEventListener('click', () => {
      const next = panel.hidden;
      panel.hidden = !next;
      btnPanel.setAttribute('aria-expanded', String(next));
    });
  }

  if (btnPause) {
    btnPause.addEventListener('click', () => {
      paused = !paused;
      btnPause.textContent = paused ? 'Resume' : 'Pause';
      if (onPauseToggle) onPauseToggle(paused);
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (onReset) onReset();
    });
  }

  if (hint && hintTimeoutMs > 0) {
    let hidden = false;
    const hideHint = () => {
      if (!hidden) {
        hidden = true;
        hint.classList.add('hidden');
      }
    };
    setTimeout(hideHint, hintTimeoutMs);
    window.addEventListener('pointerdown', hideHint, { once: true });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (btnPause) btnPause.click();
    } else if (e.key === 'r' || e.key === 'R') {
      if (onReset) onReset();
    }
  });

  return {
    isPaused: () => paused,
    guide,
    setMeta: (text) => {
      const el = document.getElementById('demo-meta');
      if (el) el.textContent = text;
    },
  };
}

export function fitCanvas(canvas, maxDpr = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.floor(window.innerWidth);
  const h = Math.floor(window.innerHeight);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  return { width: w, height: h, dpr };
}

/**
 * Returns a tick(now) helper yielding a 60Hz-normalized dtScale (1.0 at 60Hz, 0.5 at 120Hz).
 * Lets continuous simulations render at full native display refresh rate without speeding up.
 */
export function createFrameClock(maxDt = 0.05) {
  let last = 0;
  return function tick(now) {
    if (!last) {
      last = now;
      return 1;
    }
    const dt = Math.min(maxDt, Math.max(0.001, (now - last) / 1000));
    last = now;
    return dt * 60;
  };
}

/**
 * Fractional step-budget accumulator for discrete or multi-substep simulations.
 * At 120Hz, a demo that runs 10 substeps@60Hz automatically runs 5 substeps@120Hz (full 120fps, 1x speed).
 */
export function createStepBudget(maxDt = 0.05) {
  let last = 0;
  let budget = 0;
  return function consume(now, stepsPer60Hz = 1) {
    if (!last) {
      last = now;
      return Math.max(1, Math.round(stepsPer60Hz));
    }
    const dt = Math.min(maxDt, Math.max(0, (now - last) / 1000));
    last = now;
    budget += dt * 60 * stepsPer60Hz;
    // Cap accumulated budget to avoid spiral of death after background tab pause
    const cap = Math.max(stepsPer60Hz * 2, 2);
    if (budget > cap) budget = cap;
    const count = Math.floor(budget);
    budget -= count;
    return count;
  };
}
