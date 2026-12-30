/**
 * Main portfolio controller for Imari (@HappyCool121) — Solar Dark Edition (v7).
 * Orchestrates:
 *  1. Clear wide-fluted optical glass refracting a restrained centered micro-ASCII Sun & fine dot wisps
 *  2. Enlarged tactile "I like to build" JetBrains Mono glyph micro-response
 *  3. Pure typographic Hero profile actions (github, linkedin/placeholder, resume PDF)
 *  4. Real-time 60 FPS WebGL2 + GLSL volumetric raymarched Pillars of Creation cube with 18 ✦ landmarks
 *  5. 18 direct-manipulation solar-starlight ASCII & 4x4 Bayer-dither gallery spreads
 *  6. Keyboard gallery stepping, whisper corner micro-stepper & PROFILE_CONFIG colophon
 */

import { PROFILE_CONFIG, getActiveSocialLinks } from './profile-config.js';
import { PROJECTS } from '../data/projects.js';
import { mountSingleLeaseFlutedGlass } from './fluted-glass.js';
import { mountPillarsNebula } from './pillars-nebula.js';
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
   2. Pure Typographic Hero Profile Actions (github, linkedin, resume)
   ============================================================================ */
function initHeroActions() {
  const linkedinEl = document.getElementById('hero-action-linkedin');
  const statusEl = document.getElementById('hero-action-status');
  if (!linkedinEl) return;

  const configuredLinkedin = PROFILE_CONFIG.social?.linkedinUrl?.trim() || '';
  if (configuredLinkedin) {
    const anchor = document.createElement('a');
    anchor.className = 'hero-action-link';
    anchor.id = 'hero-action-linkedin';
    anchor.href = configuredLinkedin;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.innerHTML = 'linkedin <span class="link-arrow" aria-hidden="true">↗</span>';
    linkedinEl.replaceWith(anchor);
    return;
  }

  // Clean inline placeholder button when PROFILE_CONFIG.social.linkedinUrl is empty
  const defaultLabel = 'linkedin';
  const placeholderLabel = linkedinEl.dataset.placeholderLabel || 'linkedin · soon';
  let restoreTimer = 0;

  linkedinEl.addEventListener('click', () => {
    if (restoreTimer) {
      window.clearTimeout(restoreTimer);
    }
    linkedinEl.textContent = placeholderLabel;
    linkedinEl.classList.add('is-placeholder-active');
    if (statusEl) {
      statusEl.textContent = 'LinkedIn profile coming soon.';
    }
    restoreTimer = window.setTimeout(() => {
      linkedinEl.textContent = defaultLabel;
      linkedinEl.classList.remove('is-placeholder-active');
      if (statusEl) {
        statusEl.textContent = '';
      }
      restoreTimer = 0;
    }, 1500);
  });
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
  initHeroActions();
  renderProjectPages();
  mountColophon();

  mountSingleLeaseFlutedGlass(
    document.getElementById('hero-fluted-canvas'),
    document.getElementById('hero-fluted-stage'),
    'solar_sun',
  );

  window.__pillarsNebulaCtrl = mountPillarsNebula(
    document.getElementById('hero-pillars-webgl'),
    document.getElementById('hero-pillars-overlay'),
    {
      projects: PROJECTS,
      coordEl: document.getElementById('hero-pillars-coord'),
      statusEl: document.getElementById('hero-pillars-status'),
      onSelectProject(project) {
        if (!project || !project.id) return;
        const target = document.getElementById(`project-${project.id}`);
        if (!target) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      },
    },
  );

  mountProjectArtworks();
  initCornerCoordinateAndKeyboardNav();
});
