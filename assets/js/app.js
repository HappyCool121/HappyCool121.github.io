/**
 * Main portfolio controller for Imari (@HappyCool121) — minimalist-v2.
 * Orchestrates:
 *  1. Plain single-lease two-pass WebGL2 Fluted Glass top band
 *  2. Interactive Monochrome Dot- & Ring-Matrix 3D Earth Globe
 *  3. Seamless horizontal scrolling JetBrains Mono project ticker (18 links)
 *  4. 18 one-page-one-project ASCII & 4x4 Bayer-dither gallery spreads
 *  5. Whisper-minimal corner coordinate & PROFILE_CONFIG colophon social slot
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
   1. Seamless Horizontal Project Ticker (All 18 Projects)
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

/* ============================================================================
   2. 18 Full-Viewport Single-Project Gallery Spreads
   ============================================================================ */
function renderProjectPages() {
  const gallery = document.getElementById('projects');
  if (!gallery) return;

  gallery.innerHTML = PROJECTS.map((p) => {
    const linksHtml = p.links.length
      ? p.links
          .map(
            (link) =>
              `<a class="project-link${link.primary ? ' is-primary' : ''}" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} ↗</a>`,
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
   3. Whisper-Minimal Corner Coordinate (Surfaces Only Below Hero)
   ============================================================================ */
function initCornerCoordinate() {
  const coordEl = document.getElementById('corner-coord');
  const indexEl = document.getElementById('corner-index');
  const heroEl = document.getElementById('hero');
  const colophonEl = document.getElementById('colophon');
  if (!coordEl || !indexEl || !heroEl) return;

  const total = String(PROJECTS.length).padStart(2, '0');
  let heroVisible = true;
  let colophonVisible = false;
  let activeIndex = '01';

  const sync = () => {
    coordEl.classList.toggle('is-visible', !heroVisible && !colophonVisible);
    indexEl.textContent = `${activeIndex} / ${total}`;
  };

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

  document.querySelectorAll('.project-page').forEach((sec) => pageObserver.observe(sec));
  sync();
}

/* ============================================================================
   4. Colophon Social Slot & Smooth Back-to-Top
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
            }>${escapeHtml(s.label)}${s.external ? ' ↗' : ''}</a>`,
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
  renderProjectTicker();
  renderProjectPages();
  mountColophon();

  mountSingleLeaseFlutedGlass(
    document.getElementById('hero-fluted-canvas'),
    document.getElementById('hero-fluted-stage'),
    'studio_mist',
  );

  mountMonochromeGlobe(document.getElementById('hero-globe-canvas'));
  mountProjectArtworks();
  initCornerCoordinate();
});
