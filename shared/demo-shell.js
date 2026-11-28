/**
 * Shared lightweight shell utilities for emergence demos.
 * Handles capture mode (?capture=1), control panel toggle, pause/reset, collapsible guide, and canvas sizing.
 */

import { initGuide } from './demo-guide.js';

export { initGuide };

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
  const guide = isCapture ? null : initGuide(slug);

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
