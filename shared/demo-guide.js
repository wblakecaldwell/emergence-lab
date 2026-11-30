/**
 * Collapsible museum-style "Field Note" explanation card for Emergence demos.
 * Automatically mounts for any demo slug present in EXPLANATIONS.
 */

import { EXPLANATIONS } from './explanations.js';

export function detectDemoSlug() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    const seg = parts[i];
    if (seg === 'index.html') continue;
    if (EXPLANATIONS[seg]) return seg;
  }
  return null;
}

export function initGuide(explicitSlug) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('capture') === '1') return null;

  const slug = explicitSlug || detectDemoSlug();
  const data = slug ? EXPLANATIONS[slug] : null;
  if (!data) return null;

  // Avoid double-mounting if called more than once
  if (document.getElementById('demo-guide')) return null;

  const startCollapsed = window.innerWidth <= 640;

  const aside = document.createElement('aside');
  aside.id = 'demo-guide';
  aside.className = 'demo-guide' + (startCollapsed ? ' is-collapsed' : '');
  aside.setAttribute('aria-label', 'How this simulation works');

  aside.innerHTML = `
    <button class="demo-guide-toggle" type="button" aria-expanded="${String(!startCollapsed)}" aria-controls="demo-guide-body" title="Toggle explanation (I)">
      <span class="demo-guide-eyebrow">
        <span class="demo-guide-dot" aria-hidden="true"></span>
        <span class="demo-guide-kicker">Field Note</span>
      </span>
      <span class="demo-guide-action">
        <span class="demo-guide-action-label">${startCollapsed ? 'Explain' : 'Hide'}</span>
        <svg class="demo-guide-chevron" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 6l4 4 4-4"></path>
        </svg>
      </span>
    </button>
    <div id="demo-guide-body" class="demo-guide-body" ${startCollapsed ? 'aria-hidden="true"' : 'aria-hidden="false"'}>
      <div class="demo-guide-inner">
        <div class="demo-guide-category">${escapeHtml(data.category)}</div>
        <h2 class="demo-guide-headline">${escapeHtml(data.headline)}</h2>
        <p class="demo-guide-summary">${escapeHtml(data.summary)}</p>
        <div class="demo-guide-facts">
          <div class="demo-guide-fact">
            <span class="demo-guide-fact-label is-accent">Local rule</span>
            <p>${escapeHtml(data.rule)}</p>
          </div>
          <div class="demo-guide-fact">
            <span class="demo-guide-fact-label">Emergence</span>
            <p>${escapeHtml(data.emergence)}</p>
          </div>
        </div>
        <div class="demo-guide-try">
          <span class="demo-guide-try-badge">Try</span>
          <span>${escapeHtml(data.tryIt)}</span>
        </div>
        ${
          data.wiki && data.wiki.url
            ? `<a class="demo-guide-wiki" href="${escapeHtml(data.wiki.url)}" target="_blank" rel="noopener noreferrer">
          <span class="demo-guide-wiki-text">Wikipedia: <strong>${escapeHtml(data.wiki.label || 'Learn more')}</strong></span>
          <svg class="demo-guide-wiki-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 3h7v7"></path>
            <path d="M13 3L6 10"></path>
          </svg>
        </a>`
            : ''
        }
      </div>
    </div>
  `;

  document.body.appendChild(aside);

  const toggleBtn = aside.querySelector('.demo-guide-toggle');
  const bodyEl = aside.querySelector('#demo-guide-body');
  const actionLabel = aside.querySelector('.demo-guide-action-label');

  let collapsed = startCollapsed;

  function setCollapsed(next) {
    collapsed = Boolean(next);
    aside.classList.toggle('is-collapsed', collapsed);
    toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    bodyEl.setAttribute('aria-hidden', String(collapsed));
    actionLabel.textContent = collapsed ? 'Explain' : 'Hide';
  }

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setCollapsed(!collapsed);
  });

  // Prevent pointer/wheel events on the card from leaking to the canvas simulation underneath
  for (const evt of ['pointerdown', 'mousedown', 'touchstart', 'dblclick', 'wheel']) {
    aside.addEventListener(evt, (e) => e.stopPropagation());
  }

  // Keyboard shortcut: 'i' toggles the explanation card
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      setCollapsed(!collapsed);
    }
  });

  return {
    setCollapsed,
    toggle: () => setCollapsed(!collapsed),
    isCollapsed: () => collapsed,
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
