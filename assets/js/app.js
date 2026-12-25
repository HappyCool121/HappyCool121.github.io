/**
 * Main portfolio controller for Imari (@HappyCool121).
 * Orchestrates profile links, Single-Lease WebGL2 Fluted Glass, Botanical ASCII canopy,
 * interactive flagship showcases (Slarp, Canvas/Design Canvas, MUR, AdRouter),
 * Spatial Workshop Map, and Filterable Project Index.
 */

import { PROFILE_CONFIG, getActiveSocialLinks } from './profile-config.js';
import { CLUSTERS, PROJECTS } from '../data/projects.js';
import { FLUTED_PRESETS, mountSingleLeaseFlutedGlass } from './fluted-glass.js';
import { initBotanicalAscii } from './botanical-ascii.js';
import { initLineageCanvas } from './lineage-canvas.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   1. Dynamic Social Links from Centralized PROFILE_CONFIG
   ============================================================ */
function mountSocialLinks() {
  const socials = getActiveSocialLinks(PROFILE_CONFIG);
  const headerSlot = document.getElementById('header-social-slot');
  const footerSlot = document.getElementById('footer-social-slot');
  const mobileSlot = document.getElementById('mobile-social-slot');

  if (!socials.length) {
    if (headerSlot) headerSlot.hidden = true;
    if (footerSlot) footerSlot.hidden = true;
    if (mobileSlot) mobileSlot.hidden = true;
    return;
  }

  const headerHtml = socials
    .map(
      (s) =>
        `<a class="nav-social-link" href="${escapeHtml(s.href)}"${
          s.external ? ' target="_blank" rel="noopener noreferrer"' : ''
        }>${escapeHtml(s.label)}</a>`,
    )
    .join('');

  const footerHtml = socials
    .map(
      (s) =>
        `<a href="${escapeHtml(s.href)}"${
          s.external ? ' target="_blank" rel="noopener noreferrer"' : ''
        }>${escapeHtml(s.label)}${s.external ? ' ↗' : ''}</a>`,
    )
    .join('');

  if (headerSlot) {
    headerSlot.hidden = false;
    headerSlot.innerHTML = headerHtml;
  }
  if (footerSlot) {
    footerSlot.hidden = false;
    footerSlot.innerHTML = footerHtml;
  }
  if (mobileSlot) {
    mobileSlot.hidden = false;
    mobileSlot.innerHTML = footerHtml;
  }
}

/* ============================================================
   2. Hero Fluted Glass Controls & Motion Toggle
   ============================================================ */
function initHeroOptics(asciiController) {
  const canvas = document.getElementById('hero-fluted-canvas');
  const stage = document.getElementById('hero-fluted-stage');
  const presetRow = document.getElementById('fluted-preset-pills');
  const patternRow = document.getElementById('fluted-pattern-pills');
  const fluteRange = document.getElementById('fluted-count-range');
  const curveRange = document.getElementById('fluted-curve-range');
  const readoutEl = document.getElementById('fluted-readout');
  const subtitleEl = document.getElementById('fluted-preset-subtitle');
  const motionBtn = document.getElementById('motion-toggle-btn');

  const engine = mountSingleLeaseFlutedGlass(canvas, stage, 'cobalt_glacier');

  const updateReadout = () => {
    if (!engine || !readoutEl) return;
    const s = engine.getState();
    readoutEl.textContent = `${s.fluteCount} flutes · ${s.curvature.toFixed(2)} curve`;
    if (subtitleEl) subtitleEl.textContent = s.preset.subtitle;
    if (fluteRange) fluteRange.value = String(s.fluteCount);
    if (curveRange) curveRange.value = String(s.curvature);
    if (patternRow) {
      patternRow.querySelectorAll('[data-glass-pattern]').forEach((btn) => {
        const active = btn.dataset.glassPattern === s.glassPattern;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
    if (presetRow) {
      presetRow.querySelectorAll('[data-fluted-preset]').forEach((btn) => {
        const active = btn.dataset.flutedPreset === s.presetId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
  };

  if (presetRow && engine) {
    presetRow.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fluted-preset]');
      if (!btn) return;
      engine.setPreset(btn.dataset.flutedPreset);
      updateReadout();
    });
  }

  if (patternRow && engine) {
    patternRow.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-glass-pattern]');
      if (!btn) return;
      engine.setGlassPattern(btn.dataset.glassPattern);
      updateReadout();
    });
  }

  if (fluteRange && engine) {
    fluteRange.addEventListener('input', () => {
      engine.setFluteCount(fluteRange.value);
      updateReadout();
    });
  }

  if (curveRange && engine) {
    curveRange.addEventListener('input', () => {
      engine.setCurvature(curveRange.value);
      updateReadout();
    });
  }

  // Preset trigger buttons from lower graphics section
  document.querySelectorAll('[data-jump-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetId = btn.dataset.jumpPreset;
      if (engine && FLUTED_PRESETS[presetId]) {
        engine.setPreset(presetId);
        updateReadout();
      }
      stage?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  // Global motion toggle (synced with prefers-reduced-motion)
  let motionPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const syncMotionUi = () => {
    document.documentElement.dataset.motion = motionPaused ? 'paused' : 'active';
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', String(motionPaused));
      motionBtn.textContent = motionPaused ? 'Motion: Paused' : 'Motion: On';
    }
    engine?.setMotionPaused(motionPaused);
    asciiController?.setPaused(motionPaused);
  };

  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      motionPaused = !motionPaused;
      syncMotionUi();
    });
  }

  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    motionPaused = e.matches;
    syncMotionUi();
  });

  syncMotionUi();
  updateReadout();
}

/* ============================================================
   3. Slarp Interactive iPhone 16 Pro Preview (Heard / Read / Saw + Ask Slarpy)
   ============================================================ */
const SLARP_CITATIONS = Object.freeze({
  heard: {
    label: 'Heard · Spoken Transcript',
    time: '0:18',
    quote:
      '“Keep every visual highlight anchored to its exact timestamp so you can verify a claim in one tap instead of rewatching.”',
    askAnswer:
      'Slarpy linked 3 spoken takeaways from this reel and queued 1 checklist action directly from 0:18.',
    task: 'Verify timestamped citations before publishing study notes',
  },
  read: {
    label: 'Read · On-Screen Captions & Slides',
    time: '0:31',
    quote:
      'On-screen recipe card captured: “2:1 extraction ratio · 93°C water · 28s pull · grind setting 14.”',
    askAnswer:
      'Slarpy indexed the on-screen card text at 0:31 so searching “grind 14” across your library surfaces this exact frame.',
    task: 'Save espresso dial-in card (93°C · 28s) to Morning Routine',
  },
  saw: {
    label: 'Saw · Visual Scene Moments',
    time: '0:44',
    quote:
      'Visual cue detected: side-by-side layout comparison showing clean daylight spacing without dark scrims.',
    askAnswer:
      'Slarpy matched the visual frame at 0:44 with 2 similar UI breakdowns already saved in your Design References shelf.',
    task: 'Review 0:44 spacing breakdown in Design References',
  },
});

function initSlarpPreview() {
  const tabsEl = document.getElementById('slarp-citation-tabs');
  const metaEl = document.getElementById('slarp-citation-meta');
  const quoteEl = document.getElementById('slarp-citation-quote');
  const answerEl = document.getElementById('slarp-ask-answer');
  const taskBtn = document.getElementById('slarp-task-toggle');
  const taskTextEl = document.getElementById('slarp-task-text');
  if (!tabsEl || !metaEl || !quoteEl || !answerEl) return;

  let activeMode = 'heard';
  let taskSaved = false;

  const render = () => {
    const item = SLARP_CITATIONS[activeMode];
    tabsEl.querySelectorAll('[data-slarp-mode]').forEach((btn) => {
      const on = btn.dataset.slarpMode === activeMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    metaEl.textContent = `${item.label} · ${item.time}`;
    quoteEl.textContent = item.quote;
    answerEl.textContent = item.askAnswer;
    if (taskTextEl) taskTextEl.textContent = item.task;
    if (taskBtn) {
      taskBtn.classList.toggle('is-active', taskSaved);
      taskBtn.textContent = taskSaved ? 'Added to Tasks ✓' : '+ Turn Into Task';
    }
  };

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slarp-mode]');
    if (!btn) return;
    activeMode = btn.dataset.slarpMode;
    taskSaved = false;
    render();
  });

  if (taskBtn) {
    taskBtn.addEventListener('click', () => {
      taskSaved = !taskSaved;
      render();
    });
  }

  render();
}

/* ============================================================
   4. Canvas & Design Canvas Interactive Branching + Pin Preview
   ============================================================ */
const CANVAS_BRANCHES = Object.freeze({
  root: {
    title: 'Root Prompt · Real-time optical shader architecture',
    note: 'Compare two-pass GLSL refraction against native Metal compute kernels for mobile & web previews.',
    pin: '#1 · Human: Keep the studio stage borderless on pure #FFFFFF.',
  },
  glsl: {
    title: 'Branch A · Two-Pass WebGL2 Fluted Refraction',
    note: 'Pass 1 paints continuous animated waves into an FBO; Pass 2 refracts R/G/B via Snell’s law across curved ribs.',
    pin: '#1 · Agent: Verified single-lease WebGL2 context with offscreen pause.',
  },
  metal: {
    title: 'Branch B · Metal-cpp RK4 Black Hole Geodesics',
    note: 'Dispatches GPU compute threads on Apple Silicon solving Schwarzschild null geodesics in ~14 ms per frame.',
    pin: '#2 · Human: Surface Iris lineage links from v1 through Kerr spin v4.',
  },
  compare: {
    title: 'Merged Branch · Shared Design Language',
    note: 'Unite optical pastel glass, whispered ASCII typography, and flat-solid Versine states in one spatial system.',
    pin: '#2 · Agent: Pin-annotated preview confirmed 0px overflow at 390px and 1440px.',
  },
});

function initCanvasPreview() {
  const treeEl = document.getElementById('canvas-mini-tree');
  const titleEl = document.getElementById('canvas-branch-title');
  const noteEl = document.getElementById('canvas-branch-note');
  const pinEl = document.getElementById('canvas-pin-thread');
  const forkSvg = document.getElementById('canvas-fork-svg');
  const stemSvg = document.getElementById('canvas-stem-svg');
  if (!treeEl || !titleEl || !noteEl || !pinEl) return;

  let active = 'glsl';
  const render = () => {
    const data = CANVAS_BRANCHES[active];
    treeEl.querySelectorAll('[data-canvas-branch]').forEach((btn) => {
      const on = btn.dataset.canvasBranch === active;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (forkSvg) {
      forkSvg.querySelectorAll('[data-fork-target]').forEach((path) => {
        const on = active === 'root' || path.dataset.forkTarget === active;
        path.classList.toggle('is-active', on);
      });
    }
    if (stemSvg) {
      stemSvg.querySelectorAll('[data-stem-source]').forEach((path) => {
        const on = active === 'root' ? path.dataset.stemSource === 'glsl' : path.dataset.stemSource === active;
        path.classList.toggle('is-active', on);
      });
    }
    titleEl.textContent = data.title;
    noteEl.textContent = data.note;
    pinEl.textContent = data.pin;
  };

  treeEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-canvas-branch]');
    if (!btn) return;
    active = btn.dataset.canvasBranch;
    render();
  });

  render();
}

/* ============================================================
   5. MUR Dual Viewport Simulator & AdRouter Isolation Demo
   ============================================================ */
function initMurAndAdRouterDemos() {
  const murToggle = document.getElementById('mur-platform-toggle');
  const murDevice = document.getElementById('mur-device-frame');
  const murCode = document.getElementById('mur-manifest-code');
  const murBadge = document.getElementById('mur-device-badge');

  const MUR_MODES = {
    ios: {
      badge: 'iPhone 16 Pro · SwiftUI Manifest',
      code: `VStack(spacing: 12) {\n  Pill("Live Beta", fill: "#2E5BFF")\n  Card(surface: "#F6F8FC", border: 0)\n}`,
    },
    android: {
      badge: 'Pixel 9 Pro · Jetpack Compose Manifest',
      code: `Column(verticalArrangement = spacedBy(12.dp)) {\n  SurfacePill("Live Beta", color = 0xFF2E5BFF)\n  Card(containerColor = 0xFFF6F8FC)\n}`,
    },
  };

  if (murToggle && murDevice && murCode) {
    let platform = 'ios';
    const renderMur = () => {
      murDevice.dataset.platform = platform;
      murCode.textContent = MUR_MODES[platform].code;
      if (murBadge) murBadge.textContent = MUR_MODES[platform].badge;
      murToggle.querySelectorAll('[data-mur-platform]').forEach((btn) => {
        const on = btn.dataset.murPlatform === platform;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    };
    murToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mur-platform]');
      if (!btn) return;
      platform = btn.dataset.murPlatform;
      renderMur();
    });
    renderMur();
  }

  const adrToggle = document.getElementById('adrouter-mode-toggle');
  const adrChannel = document.getElementById('adrouter-display-channel');
  const adrLedger = document.getElementById('adrouter-settlement-line');
  if (adrToggle && adrChannel && adrLedger) {
    let sponsored = true;
    const renderAdRouter = () => {
      adrToggle.querySelectorAll('[data-adrouter-mode]').forEach((btn) => {
        const on = (btn.dataset.adrouterMode === 'on') === sponsored;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      adrChannel.textContent = sponsored
        ? '[DISCLOSED DISPLAY CHANNEL]  Sponsored card rendered outside LLM messages'
        : '[DISCLOSED DISPLAY CHANNEL]  Sponsorship disabled · direct pass-through';
      adrLedger.textContent = sponsored
        ? 'settlement: simulated_offset_active · prompt_mutation: 0 bytes'
        : 'settlement: direct_billing_only · prompt_mutation: 0 bytes';
    };
    adrToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-adrouter-mode]');
      if (!btn) return;
      sponsored = btn.dataset.adrouterMode === 'on';
      renderAdRouter();
    });
    renderAdRouter();
  }
}

/* ============================================================
   6. Complete Filterable Project Index
   ============================================================ */
function initProjectIndex() {
  const pillsEl = document.getElementById('index-filter-pills');
  const searchEl = document.getElementById('index-search-input');
  const countEl = document.getElementById('index-result-count');
  const gridEl = document.getElementById('index-project-grid');
  if (!pillsEl || !gridEl) return;

  let activeCategory = 'all';
  let query = '';

  const categoryCounts = Object.fromEntries(
    CLUSTERS.map((c) => [
      c.id,
      c.id === 'all'
        ? PROJECTS.length
        : PROJECTS.filter((p) => p.category === c.id).length,
    ]),
  );

  function renderPills() {
    pillsEl.innerHTML = CLUSTERS.map((c) => {
      const isActive = c.id === activeCategory;
      return `<button
        type="button"
        class="versine-pill${isActive ? ' is-active' : ''}"
        data-index-cat="${c.id}"
        aria-pressed="${isActive ? 'true' : 'false'}"
      >${escapeHtml(c.label)} <span class="pill-count">${categoryCounts[c.id]}</span></button>`;
    }).join('');
  }

  function renderCards() {
    const q = query.trim().toLowerCase();
    const filtered = PROJECTS.filter((p) => {
      const catMatch = activeCategory === 'all' || p.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const hay = [p.title, p.subtitle, p.summary, p.language, p.badge, ...p.stack]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${PROJECTS.length} builds`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = `<div class="index-empty">
        <p>No projects match “${escapeHtml(query)}”.</p>
        <button type="button" class="versine-pill is-active" id="index-reset-btn">Reset Filters</button>
      </div>`;
      const resetBtn = document.getElementById('index-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          activeCategory = 'all';
          query = '';
          if (searchEl) searchEl.value = '';
          renderPills();
          renderCards();
        });
      }
      return;
    }

    gridEl.innerHTML = filtered
      .map((p) => {
        const thumb = p.thumbnail
          ? `<div class="project-card-media">
               <img src="${escapeHtml(p.thumbnail)}" alt="${escapeHtml(p.thumbnailAlt || p.title)}" />
             </div>`
          : '';

        const links = [];
        if (p.liveUrl) {
          links.push(
            `<a class="versine-pill is-active" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">Live ↗</a>`,
          );
        }
        if (p.repoUrl) {
          links.push(
            `<a class="versine-pill" href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`,
          );
        }
        if (!p.liveUrl && !p.repoUrl) {
          links.push(`<span class="versine-chip">Private Preview</span>`);
        }

        const extraLinks =
          p.secondaryLinks && p.secondaryLinks.length
            ? `<div class="project-card-lineage">
                 ${p.secondaryLinks
                   .map(
                     (l) =>
                       `<a class="lineage-inline-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>`,
                   )
                   .join('')}
               </div>`
            : '';

        return `<article class="project-card" data-project-id="${p.id}">
          ${thumb}
          <div class="project-card-meta">
            <span class="project-card-lang">${escapeHtml(p.language)}</span>
            <span class="project-card-date">${escapeHtml(p.date)}</span>
          </div>
          <h3 class="project-card-title">${escapeHtml(p.title)}</h3>
          <p class="project-card-subtitle">${escapeHtml(p.subtitle)}</p>
          <p class="project-card-summary">${escapeHtml(p.summary)}</p>
          <div class="project-card-tags">
            ${p.stack
              .slice(0, 4)
              .map((t) => `<span class="versine-chip">${escapeHtml(t)}</span>`)
              .join('')}
          </div>
          ${extraLinks}
          <div class="project-card-actions">${links.join('')}</div>
        </article>`;
      })
      .join('');
  }

  pillsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-index-cat]');
    if (!btn) return;
    activeCategory = btn.dataset.indexCat;
    renderPills();
    renderCards();
  });

  if (searchEl) {
    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      renderCards();
    });
  }

  renderPills();
  renderCards();
}

/* ============================================================
   7. Mobile Navigation Drawer & Back-to-Top
   ============================================================ */
function initNavigation() {
  const toggleBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (toggleBtn && drawer) {
    const setOpen = (open) => {
      drawer.hidden = !open;
      toggleBtn.setAttribute('aria-expanded', String(open));
      toggleBtn.textContent = open ? 'Close' : 'Menu';
    };
    toggleBtn.addEventListener('click', () => setOpen(drawer.hidden));
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });
  }

  const backTopBtn = document.getElementById('footer-back-top');
  if (backTopBtn) {
    backTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/* ============================================================
   Bootstrap
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  mountSocialLinks();

  const ascii = initBotanicalAscii(
    document.getElementById('hero-ascii-canopy'),
    document.getElementById('adrouter-ascii-canopy'),
    document.getElementById('ascii-petal-canvas'),
  );

  initHeroOptics(ascii);
  initSlarpPreview();
  initCanvasPreview();
  initMurAndAdRouterDemos();

  initLineageCanvas({
    viewportEl: document.getElementById('lineage-viewport'),
    stageEl: document.getElementById('lineage-stage'),
    edgesSvgEl: document.getElementById('lineage-edges'),
    nodesLayerEl: document.getElementById('lineage-nodes'),
    clusterPillsEl: document.getElementById('lineage-cluster-pills'),
    inspectorEl: document.getElementById('lineage-inspector'),
    mobileListEl: document.getElementById('lineage-mobile-list'),
    zoomLabelEl: document.getElementById('lineage-zoom-label'),
    zoomInBtn: document.getElementById('lineage-zoom-in'),
    zoomOutBtn: document.getElementById('lineage-zoom-out'),
    zoomFitBtn: document.getElementById('lineage-zoom-fit'),
    zoom100Btn: document.getElementById('lineage-zoom-100'),
  });

  initProjectIndex();
  initNavigation();
});
