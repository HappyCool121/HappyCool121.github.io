/**
 * Main portfolio controller for Imari (@HappyCool121) — interactive-v3.
 * Orchestrates:
 *  1. Tactile single-lease two-pass WebGL2 Fluted Glass top band
 *  2. Tactile "I like to build" JetBrains Mono glyph micro-response
 *  3. Interactive Monochrome Dot- & Ring-Matrix 3D Earth Globe (shockwaves + transient lat/lon)
 *  4. Physics-driven scrubbable horizontal JetBrains Mono project ticker (18 links)
 *  5. 18 direct-manipulation ASCII & 4x4 Bayer-dither gallery spreads
 *  6. Keyboard gallery stepping, whisper corner micro-stepper & PROFILE_CONFIG colophon
 */

import { PROFILE_CONFIG, getActiveSocialLinks } from './profile-config.js';
import { PROJECTS } from '../data/projects.js';
import { mountSingleLeaseFlutedGlass } from './fluted-glass.js';
import { mountMonochromeGlobe } from './monochrome-globe.js';
import { mountProjectArtworks } from './project-artworks.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================================
   1. Tactile "I like to build" Monospace Glyph Micro-Response
   ============================================================================ */
function initHeroHeadingGlyphs() {
  const heading = document.getElementById('hero-heading');
  if (!heading) return;

  const originalText = heading.textContent.trim();
  heading.setAttribute('aria-label', originalText);

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const glyphs = ['+', '◦', '·', '/', '×'];
  const frag = document.createDocumentFragment();
  const timers = new WeakMap();

  for (let i = 0; i < originalText.length; i += 1) {
    const ch = originalText[i];
    if (ch === ' ') {
      frag.appendChild(document.createTextNode(' '));
      continue;
    }
    const span = document.createElement('span');
    span.className = 'hero-char';
    span.setAttribute('aria-hidden', 'true');
    span.dataset.orig = ch;
    span.textContent = ch;

    span.addEventListener('pointerenter', () => {
      if (mq.matches) return;
      const existing = timers.get(span);
      if (existing) {
        existing.forEach((id) => window.clearTimeout(id));
      }
      const startIdx = (i * 3 + Math.floor(performance.now() / 47)) % glyphs.length;
      const seq = [
        glyphs[startIdx],
        glyphs[(startIdx + 2) % glyphs.length],
        glyphs[(startIdx + 4) % glyphs.length],
      ];
      span.classList.add('is-glyph-active');
      span.textContent = seq[0];
      const ids = [
        window.setTimeout(() => {
          span.textContent = seq[1];
        }, 46),
        window.setTimeout(() => {
          span.textContent = seq[2];
        }, 94),
        window.setTimeout(() => {
          span.textContent = ch;
          span.classList.remove('is-glyph-active');
          timers.delete(span);
        }, 142),
      ];
      timers.set(span, ids);
    });

    frag.appendChild(span);
  }

  heading.textContent = '';
  heading.appendChild(frag);
}

/* ============================================================================
   2. Physics-Driven Scrubbable Horizontal Project Ticker (All 18 Projects)
   ============================================================================ */
function renderProjectTicker() {
  const track = document.getElementById('project-ticker-track');
  if (!track) return;

  const buildGroup = (isDuplicate) => {
    const items = PROJECTS.map((p) => {
      const tabAttr = isDuplicate ? ' tabindex="-1"' : '';
      return `<a class="ticker-link" href="#project-${escapeHtml(p.id)}"${tabAttr}><span class="ticker-num">${escapeHtml(p.index)}</span><span>${escapeHtml(p.tickerLabel)}</span></a><span class="ticker-sep" aria-hidden="true">·</span>`;
    }).join('');
    return `<div class="ticker-group"${isDuplicate ? ' aria-hidden="true"' : ''}>${items}</div>`;
  };

  track.innerHTML = buildGroup(false) + buildGroup(true);
}

function initPhysicsTicker() {
  const track = document.getElementById('project-ticker-track');
  const viewport = track?.closest('.ticker-viewport');
  const band = track?.closest('.ticker-band');
  const heroEl = document.getElementById('hero');
  if (!track || !viewport || !band) return;

  const firstGroup = track.querySelector('.ticker-group');
  if (!firstGroup) return;

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    offset: 0,
    groupWidth: 0,
    baseSpeed: -42,
    autoFactor: 1,
    targetAutoFactor: 1,
    throwVel: 0,
    hovered: false,
    focused: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastMoveAt: 0,
    dragMoved: false,
    suppressClickUntil: 0,
    inViewport: true,
    pageVisible: !document.hidden,
    reducedMotion: mq.matches,
    rafId: 0,
    lastNow: performance.now(),
  };

  const telemetry = {
    ready: true,
    paused: state.reducedMotion,
    offset: 0,
    velocity: 0,
    dragging: false,
    groupWidth: 0,
    dragScrubCount: 0,
    wheelScrubCount: 0,
  };
  window.__tickerState = telemetry;

  function measure() {
    const w = firstGroup.getBoundingClientRect().width;
    if (w > 10) {
      state.groupWidth = w;
      state.baseSpeed = -(w / 48); // Preserves serene 48s resting loop cadence
      telemetry.groupWidth = Math.round(w);
    }
  }

  function wrapOffset() {
    if (state.groupWidth <= 10) return;
    while (state.offset <= -state.groupWidth) {
      state.offset += state.groupWidth;
    }
    while (state.offset > 0) {
      state.offset -= state.groupWidth;
    }
  }

  function applyTransform() {
    if (state.reducedMotion) {
      track.style.transform = '';
      telemetry.offset = 0;
      return;
    }
    wrapOffset();
    track.style.transform = `translate3d(${state.offset.toFixed(2)}px, 0, 0)`;
    telemetry.offset = Number(state.offset.toFixed(2));
  }

  function updateAutoTarget() {
    state.targetAutoFactor = state.hovered || state.focused ? 0.14 : 1;
  }

  function shouldAnimate() {
    return !state.reducedMotion && state.inViewport && state.pageVisible;
  }

  function tick(now) {
    state.rafId = 0;
    if (!shouldAnimate()) {
      telemetry.paused = true;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastNow) / 1000));
    state.lastNow = now;
    if (state.groupWidth <= 10) measure();

    // Smooth deceleration on hover / acceleration back to resting drift
    const easeRate = state.targetAutoFactor < state.autoFactor ? 8.5 : 4.2;
    state.autoFactor += (state.targetAutoFactor - state.autoFactor) * (1 - Math.exp(-dt * easeRate));

    if (!state.dragging) {
      const autoVel = state.baseSpeed * state.autoFactor;
      const totalVel = autoVel + state.throwVel;
      state.offset += totalVel * dt;
      state.throwVel *= Math.pow(0.92, dt * 60);
      if (Math.abs(state.throwVel) < 0.8) state.throwVel = 0;
      telemetry.velocity = Number(totalVel.toFixed(1));
    }

    applyTransform();
    telemetry.paused = false;
    state.rafId = window.requestAnimationFrame(tick);
  }

  function syncLoop() {
    const animate = shouldAnimate();
    telemetry.paused = !animate;
    if (animate) {
      if (!state.rafId) {
        state.lastNow = performance.now();
        state.rafId = window.requestAnimationFrame(tick);
      }
    } else if (state.rafId) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  viewport.addEventListener('pointerenter', () => {
    state.hovered = true;
    updateAutoTarget();
  });

  viewport.addEventListener('pointerleave', () => {
    state.hovered = false;
    updateAutoTarget();
  });

  viewport.addEventListener('focusin', () => {
    state.focused = true;
    updateAutoTarget();
  });

  viewport.addEventListener('focusout', () => {
    state.focused = false;
    updateAutoTarget();
  });

  viewport.addEventListener('dragstart', (e) => {
    e.preventDefault();
  });

  viewport.addEventListener('pointerdown', (e) => {
    if (state.reducedMotion) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state.groupWidth <= 10) measure();
    state.dragging = true;
    state.pointerId = e.pointerId;
    state.startX = e.clientX;
    state.lastX = e.clientX;
    state.lastMoveAt = performance.now();
    state.dragMoved = false;
    state.throwVel = 0;
    telemetry.dragging = true;
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.dragging || e.pointerId !== state.pointerId) return;
    const dx = e.clientX - state.lastX;
    const totalDx = Math.abs(e.clientX - state.startX);
    if (!state.dragMoved && totalDx >= 5) {
      state.dragMoved = true;
      viewport.classList.add('is-grabbing');
      telemetry.dragScrubCount += 1;
      try {
        viewport.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events without active pointer
      }
    }
    if (state.dragMoved) {
      const now = performance.now();
      const dt = Math.max(0.004, (now - state.lastMoveAt) / 1000);
      state.lastMoveAt = now;
      state.offset += dx;
      const instVel = Math.max(-2200, Math.min(2200, dx / dt));
      state.throwVel = state.throwVel * 0.45 + instVel * 0.55;
      telemetry.velocity = Number(state.throwVel.toFixed(1));
      applyTransform();
    }
    state.lastX = e.clientX;
  });

  function finishDrag(e) {
    if (!state.dragging || (e && e.pointerId !== state.pointerId)) return;
    if (state.dragMoved) {
      state.suppressClickUntil = performance.now() + 320;
    }
    state.dragging = false;
    state.pointerId = null;
    telemetry.dragging = false;
    viewport.classList.remove('is-grabbing');
    try {
      if (e && viewport.hasPointerCapture(e.pointerId)) {
        viewport.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  }

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  viewport.addEventListener(
    'click',
    (e) => {
      if (state.dragMoved || performance.now() < state.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        state.dragMoved = false;
      }
    },
    true,
  );

  // Horizontal two-finger trackpad / wheel scrub without hijacking vertical scroll
  band.addEventListener(
    'wheel',
    (e) => {
      if (state.reducedMotion) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      if (state.groupWidth <= 10) measure();
      state.offset -= e.deltaX * 0.72;
      state.throwVel = Math.max(-1800, Math.min(1800, state.throwVel - e.deltaX * 5.2));
      telemetry.wheelScrubCount += 1;
      applyTransform();
      syncLoop();
    },
    { passive: false },
  );

  const ro = new ResizeObserver(() => {
    measure();
    applyTransform();
  });
  ro.observe(firstGroup);

  if (heroEl) {
    const io = new IntersectionObserver(
      (entries) => {
        state.inViewport = entries.some((entry) => entry.isIntersecting);
        syncLoop();
      },
      { threshold: 0.02 },
    );
    io.observe(heroEl);
  }

  document.addEventListener('visibilitychange', () => {
    state.pageVisible = !document.hidden;
    syncLoop();
  });

  mq.addEventListener('change', (e) => {
    state.reducedMotion = e.matches;
    if (state.reducedMotion) {
      state.throwVel = 0;
      state.dragging = false;
      viewport.classList.remove('is-grabbing');
    }
    applyTransform();
    syncLoop();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measure();
      applyTransform();
    });
  }

  measure();
  applyTransform();
  syncLoop();
}

/* ============================================================================
   3. 18 Full-Viewport Single-Project Gallery Spreads
   ============================================================================ */
function renderProjectPages() {
  const gallery = document.getElementById('projects');
  if (!gallery) return;

  gallery.innerHTML = PROJECTS.map((p) => {
    const linksHtml = p.links.length
      ? p.links
          .map(
            (link) =>
              `<a class="project-link${link.primary ? ' is-primary' : ''}" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} <span class="link-arrow" aria-hidden="true">↗</span></a>`,
          )
          .join('')
      : p.statusNote
        ? `<span class="project-status">${escapeHtml(p.statusNote)}</span>`
        : '';

    return `<section class="project-page layout-${escapeHtml(p.layout)}" id="project-${escapeHtml(p.id)}" data-project-id="${escapeHtml(p.id)}" data-project-index="${escapeHtml(p.index)}" aria-labelledby="title-${escapeHtml(p.id)}">
      <div class="project-inner">
        <div class="project-coord">
          <span>${escapeHtml(p.index)}</span>
          <span class="project-coord-plus" aria-hidden="true">+</span>
        </div>

        <div class="project-art-stage">
          <canvas
            class="project-art-canvas"
            data-artwork="${escapeHtml(p.artwork)}"
            aria-hidden="true"
          ></canvas>
        </div>

        <div class="project-info">
          <h2 class="project-title" id="title-${escapeHtml(p.id)}">${escapeHtml(p.title)}</h2>
          <p class="project-essence">${escapeHtml(p.essence)}</p>
          <p class="project-meta">${escapeHtml(p.meta)}</p>
          <div class="project-links">${linksHtml}</div>
        </div>
      </div>
    </section>`;
  }).join('');
}

/* ============================================================================
   4. Whisper Corner Micro-Stepper & Keyboard Gallery Stepping
   ============================================================================ */
function initCornerCoordinateAndKeyboardNav() {
  const coordEl = document.getElementById('corner-coord');
  const indexEl = document.getElementById('corner-index');
  const prevBtn = document.getElementById('corner-prev');
  const nextBtn = document.getElementById('corner-next');
  const heroEl = document.getElementById('hero');
  const colophonEl = document.getElementById('colophon');
  if (!coordEl || !indexEl || !heroEl) return;

  const projectPages = Array.from(document.querySelectorAll('.project-page'));
  const orderedSections = [heroEl, ...projectPages, ...(colophonEl ? [colophonEl] : [])];
  const total = String(PROJECTS.length).padStart(2, '0');

  let heroVisible = true;
  let colophonVisible = false;
  let activeIndex = '01';
  let lastKeyStepAt = 0;

  const sync = () => {
    coordEl.classList.toggle('is-visible', !heroVisible && !colophonVisible);
    indexEl.textContent = `${activeIndex} / ${total}`;
  };

  function getClosestSectionIdx() {
    const probeY = window.scrollY + window.innerHeight * 0.36;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < orderedSections.length; i += 1) {
      const sec = orderedSections[i];
      const top = sec.offsetTop;
      const center = top + sec.offsetHeight * 0.5;
      const dist = Math.abs(probeY - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function scrollToSectionIdx(targetIdx) {
    const clamped = Math.max(0, Math.min(orderedSections.length - 1, targetIdx));
    const target = orderedSections[clamped];
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    if (target.dataset?.projectIndex) {
      activeIndex = target.dataset.projectIndex;
      heroVisible = false;
      colophonVisible = false;
      sync();
    } else if (target === heroEl) {
      heroVisible = true;
      colophonVisible = false;
      sync();
    } else if (target === colophonEl) {
      heroVisible = false;
      colophonVisible = true;
      sync();
    }
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      scrollToSectionIdx(getClosestSectionIdx() - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      scrollToSectionIdx(getClosestSectionIdx() + 1);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    if (
      target &&
      target instanceof HTMLElement &&
      target.closest('input, textarea, select, [contenteditable="true"]')
    ) {
      return;
    }

    const key = e.key;
    const isNext = key === 'ArrowDown' || key === 'PageDown' || key === 'j' || key === 'J';
    const isPrev = key === 'ArrowUp' || key === 'PageUp' || key === 'k' || key === 'K';
    const isHome = key === 'Home';
    if (!isNext && !isPrev && !isHome) return;

    const now = performance.now();
    if (now - lastKeyStepAt < 150) {
      e.preventDefault();
      return;
    }
    lastKeyStepAt = now;
    e.preventDefault();

    if (isHome) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    const cur = getClosestSectionIdx();
    scrollToSectionIdx(cur + (isNext ? 1 : -1));
  });

  const boundaryObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === heroEl) {
          heroVisible = entry.isIntersecting;
        } else if (entry.target === colophonEl) {
          colophonVisible = entry.isIntersecting;
        }
      }
      sync();
    },
    { threshold: 0.2 },
  );
  boundaryObserver.observe(heroEl);
  if (colophonEl) boundaryObserver.observe(colophonEl);

  const pageObserver = new IntersectionObserver(
    (entries) => {
      let best = null;
      for (const entry of entries) {
        if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
          best = entry;
        }
      }
      if (best?.target?.dataset?.projectIndex) {
        activeIndex = best.target.dataset.projectIndex;
        sync();
      }
    },
    { threshold: [0.35, 0.55, 0.75] },
  );

  projectPages.forEach((sec) => pageObserver.observe(sec));
  sync();
}

/* ============================================================================
   5. Colophon Social Slot & Smooth Back-to-Top
   ============================================================================ */
function mountColophon() {
  const socials = getActiveSocialLinks(PROFILE_CONFIG);
  const slot = document.getElementById('footer-social-slot');
  if (slot) {
    if (!socials.length) {
      slot.hidden = true;
    } else {
      slot.hidden = false;
      slot.innerHTML = socials
        .map(
          (s) =>
            `<a href="${escapeHtml(s.href)}"${
              s.external ? ' target="_blank" rel="noopener noreferrer"' : ''
            }>${escapeHtml(s.label)}${s.external ? ' <span class="link-arrow" aria-hidden="true">↗</span>' : ''}</a>`,
        )
        .join('');
    }
  }

  const backTopBtn = document.getElementById('colophon-back-top');
  if (backTopBtn) {
    backTopBtn.addEventListener('click', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }
}

/* ============================================================================
   Bootstrap
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initHeroHeadingGlyphs();
  renderProjectTicker();
  renderProjectPages();
  mountColophon();

  mountSingleLeaseFlutedGlass(
    document.getElementById('hero-fluted-canvas'),
    document.getElementById('hero-fluted-stage'),
    'studio_mist',
  );

  mountMonochromeGlobe(document.getElementById('hero-globe-canvas'));
  initPhysicsTicker();
  mountProjectArtworks();
  initCornerCoordinateAndKeyboardNav();
});
