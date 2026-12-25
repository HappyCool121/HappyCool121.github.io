/**
 * Interactive Spatial Project Lineage Canvas ("The Workshop Map").
 * Inspired directly by HappyCool121/canvas and HappyCool121/design-canvas:
 *  - Drag-pan + zoom presets (Fit / 100% / +/-)
 *  - Flat-solid cluster filter pills and clickable project nodes (0px borders)
 *  - Dynamic SVG cubic Bezier lineage edges highlighting selected node relationships
 *  - Flat-solid right inspector panel + touch-friendly mobile list parity
 */

import { MAP_CLUSTERS, PROJECTS, PROJECT_BY_ID } from '../data/projects.js';

const WORLD_W = 1420;
const WORLD_H = 760;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initLineageCanvas({
  viewportEl,
  stageEl,
  edgesSvgEl,
  nodesLayerEl,
  clusterPillsEl,
  inspectorEl,
  mobileListEl,
  zoomLabelEl,
  zoomInBtn,
  zoomOutBtn,
  zoomFitBtn,
  zoom100Btn,
}) {
  if (!viewportEl || !stageEl || !edgesSvgEl || !nodesLayerEl || !inspectorEl) {
    return null;
  }

  let selectedId = 'fluted-glass';
  let activeCluster = 'all';
  let scale = 0.72;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let dragMoved = false;
  let startX = 0;
  let startY = 0;
  let originTx = 0;
  let originTy = 0;

  // Deduplicate undirected lineage edges for clean SVG rendering
  const edges = [];
  const edgeKeys = new Set();
  for (const project of PROJECTS) {
    for (const targetId of project.connections || []) {
      const target = PROJECT_BY_ID[targetId];
      if (!target) continue;
      const key = [project.id, targetId].sort().join('--');
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({ key, from: project, to: target });
    }
  }

  function applyTransform() {
    stageEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    if (zoomLabelEl) {
      zoomLabelEl.textContent = `${Math.round(scale * 100)}%`;
    }
  }

  function fitToViewport(clusterId = activeCluster) {
    const rect = viewportEl.getBoundingClientRect();
    const vw = Math.max(280, rect.width);
    const vh = Math.max(260, rect.height);

    const visible =
      clusterId === 'all'
        ? PROJECTS
        : PROJECTS.filter((p) => p.mapCluster === clusterId);

    const xs = visible.map((p) => p.mapPos.x);
    const ys = visible.map((p) => p.mapPos.y);
    const minX = Math.max(0, Math.min(...xs) - 130);
    const maxX = Math.min(WORLD_W, Math.max(...xs) + 150);
    const minY = Math.max(0, Math.min(...ys) - 90);
    const maxY = Math.min(WORLD_H, Math.max(...ys) + 95);

    const spanW = Math.max(320, maxX - minX);
    const spanH = Math.max(240, maxY - minY);
    const nextScale = Math.min(1.12, Math.max(0.24, Math.min((vw - 28) / spanW, (vh - 28) / spanH)));

    scale = nextScale;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    tx = vw / 2 - cx * scale;
    ty = vh / 2 - cy * scale;
    applyTransform();
  }

  function setZoom(nextScale, focusPoint = null) {
    const clamped = Math.min(1.45, Math.max(0.24, nextScale));
    const rect = viewportEl.getBoundingClientRect();
    const fx = focusPoint ? focusPoint.x : rect.width / 2;
    const fy = focusPoint ? focusPoint.y : rect.height / 2;

    const worldX = (fx - tx) / scale;
    const worldY = (fy - ty) / scale;
    scale = clamped;
    tx = fx - worldX * scale;
    ty = fy - worldY * scale;
    applyTransform();
  }

  function centerOnNode(id) {
    const node = PROJECT_BY_ID[id];
    if (!node) return;
    const rect = viewportEl.getBoundingClientRect();
    tx = rect.width / 2 - node.mapPos.x * scale;
    ty = rect.height / 2 - node.mapPos.y * scale;
    applyTransform();
  }

  // Render Cluster Filter Pills (Flat-Solid Versine UI — zero borders)
  function renderClusterPills() {
    if (!clusterPillsEl) return;
    clusterPillsEl.innerHTML = MAP_CLUSTERS.map((c) => {
      const isActive = c.id === activeCluster;
      return `<button
        type="button"
        class="versine-pill${isActive ? ' is-active' : ''}"
        data-map-cluster="${c.id}"
        aria-pressed="${isActive ? 'true' : 'false'}"
      >${escapeHtml(c.label)}</button>`;
    }).join('');
  }

  // Render SVG Cubic Bezier Lineage Edges
  function renderEdges() {
    const selected = PROJECT_BY_ID[selectedId];
    const connectedSet = new Set(selected?.connections || []);

    edgesSvgEl.setAttribute('viewBox', `0 0 ${WORLD_W} ${WORLD_H}`);
    edgesSvgEl.innerHTML = edges
      .map(({ from, to }) => {
        const isHighlighted =
          (from.id === selectedId && connectedSet.has(to.id)) ||
          (to.id === selectedId && connectedSet.has(from.id));
        const inCluster =
          activeCluster === 'all' ||
          from.mapCluster === activeCluster ||
          to.mapCluster === activeCluster;

        const dx = (to.mapPos.x - from.mapPos.x) * 0.45;
        const d = `M ${from.mapPos.x} ${from.mapPos.y} C ${from.mapPos.x + dx} ${from.mapPos.y}, ${to.mapPos.x - dx} ${to.mapPos.y}, ${to.mapPos.x} ${to.mapPos.y}`;

        const cls = [
          'lineage-edge',
          isHighlighted ? 'is-highlighted' : '',
          !inCluster ? 'is-muted' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return `<path class="${cls}" d="${d}" />`;
      })
      .join('');
  }

  // Render Spatial Nodes on the Infinite Canvas
  function renderNodes() {
    const selected = PROJECT_BY_ID[selectedId];
    const connectedSet = new Set(selected?.connections || []);

    nodesLayerEl.innerHTML = PROJECTS.map((p) => {
      const isSelected = p.id === selectedId;
      const isNeighbor = connectedSet.has(p.id);
      const inCluster = activeCluster === 'all' || p.mapCluster === activeCluster;
      const cls = [
        'lineage-node',
        isSelected ? 'is-active' : '',
        isNeighbor ? 'is-neighbor' : '',
        !inCluster ? 'is-dimmed' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return `<button
        type="button"
        class="${cls}"
        data-node-id="${p.id}"
        style="left:${p.mapPos.x}px;top:${p.mapPos.y}px"
        aria-pressed="${isSelected ? 'true' : 'false'}"
      >
        <span class="lineage-node-dot" data-cluster="${p.mapCluster}"></span>
        <span class="lineage-node-text">
          <strong>${escapeHtml(p.title)}</strong>
          <small>${escapeHtml(p.language)}</small>
        </span>
      </button>`;
    }).join('');
  }

  // Render Flat-Solid Inspector Panel
  function renderInspector() {
    const p = PROJECT_BY_ID[selectedId] || PROJECTS[0];
    const clusterMeta = MAP_CLUSTERS.find((c) => c.id === p.mapCluster);
    const neighbors = (p.connections || [])
      .map((cid) => PROJECT_BY_ID[cid])
      .filter(Boolean);

    const actions = [];
    if (p.liveUrl) {
      actions.push(
        `<a class="versine-pill is-active" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">Open Live ↗</a>`,
      );
    }
    if (p.repoUrl) {
      actions.push(
        `<a class="versine-pill" href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub Repo ↗</a>`,
      );
    }
    if (!p.liveUrl && !p.repoUrl) {
      actions.push(`<span class="versine-pill is-static">Private Preview Showcase</span>`);
    }

    const secondaryHtml =
      p.secondaryLinks && p.secondaryLinks.length
        ? `<div class="inspector-secondary">
            <span class="inspector-label">Related Public Repos</span>
            <div class="inspector-chip-row">
              ${p.secondaryLinks
                .map(
                  (link) =>
                    `<a class="versine-chip" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} ↗</a>`,
                )
                .join('')}
            </div>
          </div>`
        : '';

    const thumbHtml = p.thumbnail
      ? `<div class="inspector-thumb">
           <img src="${escapeHtml(p.thumbnail)}" alt="${escapeHtml(p.thumbnailAlt || p.title)}" />
         </div>`
      : '';

    inspectorEl.innerHTML = `
      <div class="inspector-head">
        <span class="inspector-cluster">${escapeHtml(clusterMeta?.label || p.mapCluster)}</span>
        <span class="inspector-date">${escapeHtml(p.date)}</span>
      </div>
      <h3 class="inspector-title" data-inspector-title>${escapeHtml(p.title)}</h3>
      <p class="inspector-subtitle">${escapeHtml(p.subtitle)}</p>
      ${thumbHtml}
      <p class="inspector-summary">${escapeHtml(p.summary)}</p>
      <div class="inspector-section">
        <span class="inspector-label">Stack</span>
        <div class="inspector-chip-row">
          ${p.stack.map((s) => `<span class="versine-chip">${escapeHtml(s)}</span>`).join('')}
        </div>
      </div>
      ${secondaryHtml}
      <div class="inspector-section">
        <span class="inspector-label">Lineage Connections (${neighbors.length})</span>
        <div class="inspector-chip-row">
          ${neighbors
            .map(
              (n) =>
                `<button type="button" class="versine-chip is-interactive" data-jump-node="${n.id}">${escapeHtml(n.title)} →</button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="inspector-actions">${actions.join('')}</div>
    `;
  }

  // Render Touch-Friendly Mobile Node Picker Parity
  function renderMobileList() {
    if (!mobileListEl) return;
    const filtered =
      activeCluster === 'all'
        ? PROJECTS
        : PROJECTS.filter((p) => p.mapCluster === activeCluster);

    mobileListEl.innerHTML = filtered
      .map((p) => {
        const isActive = p.id === selectedId;
        return `<button
          type="button"
          class="versine-pill${isActive ? ' is-active' : ''}"
          data-mobile-node="${p.id}"
          aria-pressed="${isActive ? 'true' : 'false'}"
        >${escapeHtml(p.title)}</button>`;
      })
      .join('');
  }

  function selectNode(id, recenter = false) {
    if (!PROJECT_BY_ID[id]) return;
    selectedId = id;
    renderEdges();
    renderNodes();
    renderInspector();
    renderMobileList();
    if (recenter) centerOnNode(id);
  }

  // Interactions
  if (clusterPillsEl) {
    clusterPillsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-map-cluster]');
      if (!btn) return;
      activeCluster = btn.dataset.mapCluster;
      renderClusterPills();
      // If selected node is outside the chosen cluster, select first node in that cluster
      if (activeCluster !== 'all' && PROJECT_BY_ID[selectedId]?.mapCluster !== activeCluster) {
        const first = PROJECTS.find((p) => p.mapCluster === activeCluster);
        if (first) selectedId = first.id;
      }
      renderEdges();
      renderNodes();
      renderInspector();
      renderMobileList();
      fitToViewport(activeCluster);
    });
  }

  nodesLayerEl.addEventListener('click', (e) => {
    if (dragMoved) return;
    const btn = e.target.closest('[data-node-id]');
    if (!btn) return;
    selectNode(btn.dataset.nodeId, false);
  });

  inspectorEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-node]');
    if (!btn) return;
    selectNode(btn.dataset.jumpNode, true);
  });

  if (mobileListEl) {
    mobileListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mobile-node]');
      if (!btn) return;
      selectNode(btn.dataset.mobileNode, true);
    });
  }

  // Drag-to-pan on viewport
  viewportEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    dragging = true;
    dragMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    originTx = tx;
    originTy = ty;
    viewportEl.classList.add('is-dragging');
    viewportEl.setPointerCapture(e.pointerId);
  });

  viewportEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
    tx = originTx + dx;
    ty = originTy + dy;
    applyTransform();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    viewportEl.classList.remove('is-dragging');
    if (viewportEl.hasPointerCapture(e.pointerId)) {
      viewportEl.releasePointerCapture(e.pointerId);
    }
    window.setTimeout(() => {
      dragMoved = false;
    }, 30);
  };
  viewportEl.addEventListener('pointerup', endDrag);
  viewportEl.addEventListener('pointercancel', endDrag);

  // Ctrl/Cmd + Wheel zoom (preserves normal page scroll otherwise)
  viewportEl.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = viewportEl.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoom(scale * factor, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    },
    { passive: false },
  );

  if (zoomInBtn) zoomInBtn.addEventListener('click', () => setZoom(scale * 1.18));
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => setZoom(scale * 0.84));
  if (zoomFitBtn) zoomFitBtn.addEventListener('click', () => fitToViewport(activeCluster));
  if (zoom100Btn) {
    zoom100Btn.addEventListener('click', () => {
      scale = 1.0;
      centerOnNode(selectedId);
    });
  }

  const ro = new ResizeObserver(() => fitToViewport(activeCluster));
  ro.observe(viewportEl);

  renderClusterPills();
  renderEdges();
  renderNodes();
  renderInspector();
  renderMobileList();
  fitToViewport('all');

  return { selectNode, fitToViewport };
}
