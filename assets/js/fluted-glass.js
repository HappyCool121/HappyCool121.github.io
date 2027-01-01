/**
 * Pure 2x DPR Interactive Micro-ASCII Hero Sun Engine (v10)
 *
 * Renders the unadorned Panel-A micro-ASCII Sun directly onto a 2D canvas over
 * pure #06070A obsidian space with zero fluted-glass ribs, zero WebGL2 lens
 * refraction, zero glass specular sheen, and zero curved meniscus arc:
 *  - High-density 1:1 JetBrains Mono alphanumeric density ramp
 *    (. · : | 1 i l t f r -> c..* -> k..& -> $ # 8 B W M) baked into a crisp
 *    2.0x-2.5x DPR Retina sprite atlas.
 *  - Deep ember-to-gold contrast-shaped ramp: dim umber/rust fringes fading
 *    seamlessly into exact rgb(6, 7, 10) (#06070A) obsidian space across the
 *    left, right, and lower flanks -> burnt-orange body -> warm solar gold
 *    dense core -> subtle warm starlight-ivory focal highlights (<10%).
 *  - Delicate pinpoint micro-dot corona wisps peeling in coherent curved streams
 *    off active solar crests and pointer/click wave disturbances.
 *  - Damped shallow-water PDE pointer wake & click splash ripple physics.
 *  - Auto-pauses requestAnimationFrame when offscreen (IntersectionObserver),
 *    document.hidden, or prefers-reduced-motion: reduce.
 */

export const FLUTED_PRESETS = Object.freeze({
  solar_sun: {
    id: 'solar_sun',
    name: 'Pure Micro-ASCII Sun v10',
    renderMode: 'pure-2d-ascii-sun',
    fallbackGradient:
      'radial-gradient(ellipse 46% 58% at 50% 0%, rgba(217, 91, 20, 0.28) 0%, rgba(110, 35, 11, 0.14) 44%, rgba(6, 7, 10, 0) 78%)',
  },
});

const SPACE_BG = '#06070A';
const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Semicircular solar dome envelope reach measured downward from top edge [0..1].
 * Used purely as a soft organic envelope for the centered ASCII Sun mound and
 * fading corona wisps (never drawn as a visible boundary or meniscus arc).
 */
export function solarLimbReach(nx) {
  const dx = (nx - 0.5) * 2.0;
  return clamp(Math.sqrt(Math.max(0.01, 1.46 - dx * dx)) - 0.43, 0.22, 0.84);
}

/**
 * Coherent Micro-ASCII Inverted Sun & Fine Micro-Dot Corona Wisp Simulation (v10)
 * Renders directly onto the target 2D canvas at native 2.0x-2.5x DPR resolution
 * for razor-sharp 1:1 glyphs over exact #06070A obsidian space.
 */
function createMicroAsciiSunSim() {
  const atlasCanvas = document.createElement('canvas');
  const atlasCtx = atlasCanvas.getContext('2d', { alpha: true });

  const dotCanvas = document.createElement('canvas');
  const dotCtx = dotCanvas.getContext('2d', { alpha: true });

  // Exact Panel-A coherent 37-glyph alphanumeric density progression
  const RAMP_GLYPHS = [
    '.', '·', ':', '|', '1', 'i', 'l', 't', 'f', 'r',           // 0..9   Outer fringe (0.06 - 0.22)
    'c', 'v', 'x', 'z', 'u', 'n', 'o', 'a', '+', '*',           // 10..19 Lower-mid slope (0.22 - 0.45)
    'k', 'h', 'd', 'p', 'm', 'w', '0', 'X', 'Z', '%', '&',      // 20..30 Upper-mid body (0.45 - 0.72)
    '$', '#', '8', 'B', 'W', 'M',                               // 31..36 Dense core / crest (0.72 - 1.00)
  ];

  // 16 finely-graduated deep ember-to-gold stops with built-in alpha for restrained contrast
  const COLOR_STOPS = [
    'rgba(58, 19, 7, 0.30)',     // 0:  #3A1307 dim deep umber
    'rgba(74, 24, 8, 0.38)',     // 1
    'rgba(92, 30, 10, 0.46)',    // 2
    'rgba(110, 35, 11, 0.54)',   // 3:  #6E230B dark rust
    'rgba(134, 44, 12, 0.61)',   // 4
    'rgba(158, 53, 13, 0.68)',   // 5:  #9E350D rich burnt-orange / dark copper
    'rgba(178, 65, 15, 0.74)',   // 6
    'rgba(198, 78, 17, 0.80)',   // 7
    'rgba(217, 91, 20, 0.86)',   // 8:  #D95B14 burnt-orange
    'rgba(229, 115, 23, 0.88)',  // 9
    'rgba(234, 132, 26, 0.91)',  // 10: #EA841A warm amber-gold
    'rgba(245, 156, 44, 0.93)',  // 11
    'rgba(255, 179, 64, 0.95)',  // 12: #FFB340 warm amber-gold peak
    'rgba(255, 206, 112, 0.96)', // 13
    'rgba(255, 226, 154, 0.97)', // 14: #FFE29A soft warm gold-ivory
    'rgba(255, 244, 212, 0.98)', // 15: #FFF4D4 warm ivory focal peak
  ];

  const DOT_COLORS = [
    ['rgba(255, 244, 212, 0.96)', 'rgba(255, 218, 130, 0.34)'], // 0: crisp warm ivory pinpoint
    ['rgba(255, 226, 154, 0.92)', 'rgba(255, 179, 64, 0.28)'],  // 1: soft gold-ivory pinpoint
    ['rgba(255, 179, 64, 0.84)', 'rgba(217, 91, 20, 0.22)'],    // 2: warm amber pinpoint
    ['rgba(217, 91, 20, 0.72)', 'rgba(158, 53, 13, 0.14)'],     // 3: cooling ember pinpoint
  ];

  let cols = 339;
  let rows = 32;
  let pxW = 2880;
  let pxH = 424;
  let cssW = 1440;
  let cssH = 212;
  let asciiDpr = 2.0;
  let cellWidthCss = 4.25;
  let cellHeightCss = 6.63;
  let fontSizeCss = 6.4;
  let atlasCW = 12;
  let atlasCH = 18;
  let atlasFontPx = 0;
  let dotSpriteSize = 10;
  let atlasDirty = true;

  let h = new Float32Array(cols);
  let v = new Float32Array(cols);
  let domeSurf = new Float32Array(cols);

  const wisps = [];
  const MAX_WISPS = 112;
  let simClock = 1.65;
  let nextAmbientWispAt = 1.85;
  let wispSeq = 0;
  let totalDropletsSpawned = 0;
  let disturbanceCount = 0;
  let lastActiveGlyphCells = 0;
  let lastFocalPeakCells = 0;
  let lastWaveEnergy = 0;

  function hashRand(seed) {
    let n = Math.imul((seed | 0) ^ 0x45d9f3b, 0x27d4eb2d);
    n = Math.imul(n ^ (n >>> 15), 0x165667b1);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  /**
   * Horizontal half-span of the centered inverted micro-ASCII Sun dome:
   *  - Desktop (>= 900px): 0.345 -> strong core in |x-0.5| <= 0.18, rust fringes across 0.18..0.34,
   *    pure #06070A obsidian space across outer flanks x < 0.14 and x > 0.86.
   *  - Compact mobile (390px / 320px): slightly wider relative span (~0.42-0.44).
   */
  function getDomeHalfSpan() {
    if (cssW >= 900) return 0.345;
    const t = (clamp(cssW, 320, 900) - 320) / 580;
    return 0.44 - t * 0.095;
  }

  function mapIntensityToColorIndex(intensity) {
    if (intensity < 0.25) {
      const f = clamp((intensity - 0.06) / 0.19, 0, 1);
      return Math.round(f * 3);
    }
    if (intensity < 0.68) {
      const f = clamp((intensity - 0.25) / 0.43, 0, 1);
      return 4 + Math.round(f * 4);
    }
    if (intensity < 0.88) {
      const f = clamp((intensity - 0.68) / 0.20, 0, 1);
      return 9 + Math.round(f * 3);
    }
    const f = clamp((intensity - 0.88) / 0.12, 0, 1);
    return 13 + Math.round(f * 2);
  }

  function mapIntensityToGlyphIndex(intensity, col, row, u) {
    const cellSeed = hashRand(((col * 374761393) ^ (row * 668265263)) & 0x7fffffff);
    const slowPhase = 0.5 + 0.5 * Math.sin(cellSeed * 6.2831853 + simClock * 0.38 - u * 2.2);
    const jitter = slowPhase * 2 - 1;

    if (intensity < 0.22) {
      const f = clamp((intensity - 0.06) / 0.16, 0, 1);
      const spread = 1.65 * smoothstep(0.08, 0.20, intensity);
      return clamp(Math.round(f * 9 + jitter * spread), 0, 9);
    }
    if (intensity < 0.45) {
      const f = clamp((intensity - 0.22) / 0.23, 0, 1);
      return clamp(Math.round(10 + f * 9 + jitter * 2.6), 10, 19);
    }
    if (intensity < 0.72) {
      const f = clamp((intensity - 0.45) / 0.27, 0, 1);
      return clamp(Math.round(20 + f * 10 + jitter * 3.1), 20, 30);
    }
    const f = clamp((intensity - 0.72) / 0.28, 0, 1);
    return clamp(Math.round(31 + f * 5 + jitter * 2.35), 31, 36);
  }

  function rebuildAtlas() {
    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const targetFontPx = Math.max(10, fontSizeCss * asciiDpr);
    atlasFontPx = targetFontPx;
    atlasCW = Math.max(10, Math.ceil(cellW * 1.18));
    atlasCH = Math.max(12, Math.ceil(cellH * 1.18));

    atlasCanvas.width = atlasCW * RAMP_GLYPHS.length;
    atlasCanvas.height = atlasCH * COLOR_STOPS.length;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    atlasCtx.font = `500 ${targetFontPx.toFixed(2)}px ${MONO_FONT}`;
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';

    for (let ci = 0; ci < COLOR_STOPS.length; ci += 1) {
      atlasCtx.fillStyle = COLOR_STOPS[ci];
      const cy = (ci + 0.5) * atlasCH;
      for (let gi = 0; gi < RAMP_GLYPHS.length; gi += 1) {
        const cx = (gi + 0.5) * atlasCW;
        atlasCtx.fillText(RAMP_GLYPHS[gi], cx, cy);
      }
    }

    // Bake razor-crisp pinpoint micro-dot corona sprites (~1.4-2.0px CSS diameter)
    dotSpriteSize = Math.max(8, Math.ceil(3.2 * asciiDpr));
    dotCanvas.width = dotSpriteSize * DOT_COLORS.length;
    dotCanvas.height = dotSpriteSize;
    dotCtx.clearRect(0, 0, dotCanvas.width, dotCanvas.height);
    const rCenter = dotSpriteSize * 0.5;
    const coreRad = 0.78 * asciiDpr;
    const haloRad = 1.14 * asciiDpr;

    for (let di = 0; di < DOT_COLORS.length; di += 1) {
      const cx = (di + 0.5) * dotSpriteSize;
      const grad = dotCtx.createRadialGradient(cx, rCenter, 0, cx, rCenter, haloRad);
      grad.addColorStop(0.0, DOT_COLORS[di][0]);
      grad.addColorStop(0.68, DOT_COLORS[di][0]);
      grad.addColorStop(0.88, DOT_COLORS[di][1]);
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      dotCtx.fillStyle = grad;
      dotCtx.beginPath();
      dotCtx.arc(cx, rCenter, haloRad, 0, Math.PI * 2);
      dotCtx.fill();

      dotCtx.fillStyle = DOT_COLORS[di][0];
      dotCtx.beginPath();
      dotCtx.arc(cx, rCenter, coreRad * 0.82, 0, Math.PI * 2);
      dotCtx.fill();
    }

    atlasDirty = false;
  }

  function markFontDirty() {
    atlasDirty = true;
  }

  function recomputeDomeSurface() {
    const denom = Math.max(1, cols - 1);
    const halfSpan = getDomeHalfSpan();
    let energySum = 0;

    for (let i = 0; i < cols; i += 1) {
      const nx = i / denom;
      const u = (nx - 0.5) / halfSpan;
      const absU = Math.abs(u);
      energySum += h[i] * h[i] + v[i] * v[i] * 0.04;

      if (absU >= 1.0) {
        domeSurf[i] = 0;
        continue;
      }

      // Smooth centered Panel-A inverted sculptural dome tapering cleanly to zero at |u|=1
      const win = smoothstep(1.0, 0.62, absU);
      const bell = (Math.exp(-u * u * 3.15) * 0.50 + Math.pow(Math.max(0, 1 - u * u), 1.75) * 0.088) * win;

      // 3 slow, low-frequency coherent harmonic solar swells
      const swell =
        (0.036 * Math.sin(u * 3.6 - simClock * 0.68) +
          0.022 * Math.sin(u * 6.8 + simClock * 0.46 + 1.2) +
          0.011 * Math.cos(u * 10.6 - simClock * 0.84)) *
        Math.exp(-u * u * 2.1) *
        win;

      const pdeOffset = h[i] * 0.30 * win;
      const maxReach = Math.max(0, solarLimbReach(nx) - 0.082);
      domeSurf[i] = clamp(bell + swell + pdeOffset, 0, maxReach);
    }

    lastWaveEnergy = Math.sqrt(energySum / cols);
  }

  function resize(nextCssW, nextCssH, nextDisplayDpr) {
    const safeW = Math.max(240, nextCssW);
    const safeH = Math.max(120, nextCssH);

    // Crisp 2x DPR Retina backing resolution for 1:1 razor-sharp JetBrains Mono glyphs
    const nextAsciiDpr = clamp(Math.max(nextDisplayDpr || 1, 2.0), 2.0, 2.5);
    const nextPxW = Math.max(2, Math.round(safeW * nextAsciiDpr));
    const nextPxH = Math.max(2, Math.round(safeH * nextAsciiDpr));

    // Non-overlapping 1:1 JetBrains Mono micro-ASCII grid (cellWidthCss >= fontSizeCss * 0.64)
    const targetCols = clamp(Math.round(safeW / 4.25), 74, 344);
    const targetRows = clamp(Math.round(safeH / 6.60), 24, 34);

    cssW = safeW;
    cssH = safeH;
    cellWidthCss = Number((safeW / targetCols).toFixed(2));
    cellHeightCss = Number((safeH / targetRows).toFixed(2));
    fontSizeCss = Number((safeW >= 768 ? 6.4 : 6.1).toFixed(2));

    if (
      nextPxW === pxW &&
      nextPxH === pxH &&
      Math.abs(nextAsciiDpr - asciiDpr) < 0.01 &&
      targetCols === cols &&
      targetRows === rows
    ) {
      return { pxW, pxH, resized: false };
    }

    pxW = nextPxW;
    pxH = nextPxH;
    asciiDpr = nextAsciiDpr;

    if (targetCols !== cols) {
      const nextH = new Float32Array(targetCols);
      const nextV = new Float32Array(targetCols);
      for (let i = 0; i < targetCols; i += 1) {
        const src = (i / Math.max(1, targetCols - 1)) * (cols - 1);
        const i0 = Math.floor(src);
        const i1 = Math.min(cols - 1, i0 + 1);
        const f = src - i0;
        nextH[i] = h[i0] * (1 - f) + h[i1] * f;
        nextV[i] = v[i0] * (1 - f) + v[i1] * f;
      }
      cols = targetCols;
      h = nextH;
      v = nextV;
      domeSurf = new Float32Array(cols);
    }
    rows = targetRows;
    atlasDirty = true;
    recomputeDomeSurface();
    return { pxW, pxH, resized: true };
  }

  function pushWisp(x, y, vx, vy, ax, ay, scale, colorIdx, maxAge) {
    if (wisps.length >= MAX_WISPS) {
      wisps.shift();
    }
    wisps.push({
      x: clamp(x, 0.14, 0.86),
      y: clamp(y, 0.06, solarLimbReach(clamp(x, 0.14, 0.86)) - 0.032),
      vx,
      vy,
      ax,
      ay,
      scale,
      colorIdx,
      age: 0,
      maxAge,
    });
    totalDropletsSpawned += 1;
  }

  function spawnWispStream(originNx, dirSign, count, boost = 1.0) {
    recomputeDomeSurface();
    const halfSpan = getDomeHalfSpan();
    const minNx = 0.5 - halfSpan * 0.68;
    const maxNx = 0.5 + halfSpan * 0.68;
    const clampedNx = clamp(originNx, minNx, maxNx);
    const colIdx = clamp(Math.round(clampedNx * (cols - 1)), 0, cols - 1);
    const surfY = Math.max(0.14, domeSurf[colIdx]);
    const limbLimit = solarLimbReach(clampedNx) - 0.032;
    if (surfY >= limbLimit - 0.02) return;

    wispSeq += 1;
    const baseDir = dirSign !== 0 ? Math.sign(dirSign) : clampedNx < 0.5 ? -1 : 1;
    const ribbonSpanX = (0.040 + (boost - 0.85) * 0.032) * (cssW < 640 ? 1.55 : 1.0);

    for (let k = 0; k < count; k += 1) {
      const frac = count > 1 ? k / (count - 1) : 0;
      const r1 = hashRand(wispSeq * 137 + k * 31);
      const r2 = hashRand(wispSeq * 89 + k * 53);

      const taper = 1.0 - frac * 0.72;
      const rowOffset = ((k % 3) - 1) * 0.011 * taper + (r2 - 0.5) * 0.006 * taper;
      const arcDrop = Math.pow(frac, 0.78) * 0.068 * Math.sin((0.28 + frac * 0.68) * Math.PI);
      const startX = clampedNx + baseDir * (frac * ribbonSpanX + (r1 - 0.5) * 0.004 * taper);
      const localCol = clamp(Math.round(clamp(startX, 0.14, 0.86) * (cols - 1)), 0, cols - 1);
      const localSurf = Math.max(0.10, domeSurf[localCol]);
      const startY = Math.min(
        solarLimbReach(clamp(startX, 0.14, 0.86)) - 0.042,
        localSurf + 0.004 + arcDrop + rowOffset,
      );

      const vx = baseDir * (0.038 + frac * 0.034 + (r1 - 0.5) * 0.008) * boost;
      const vy = (0.062 + (1 - frac * 0.60) * 0.048 + (r2 - 0.5) * 0.012) * boost;
      const ax = baseDir * 0.016;
      const ay = -(0.16 + frac * 0.08);
      const scale = 0.82 + (1 - frac * 0.34) * 0.36 + (r1 - 0.5) * 0.10;
      const colorIdx = frac < 0.42 ? 0 : frac < 0.74 ? 1 : r2 > 0.42 ? 2 : 3;
      const maxAge = 1.35 + frac * 0.45 + r2 * 0.22;

      pushWisp(startX, startY, vx, vy, ax, ay, scale, colorIdx, maxAge);
    }
  }

  function spawnAmbientStream(preferredNx = null) {
    recomputeDomeSurface();
    wispSeq += 1;
    const halfSpan = getDomeHalfSpan();
    const minNx = 0.5 - halfSpan * 0.58;
    const maxNx = 0.5 + halfSpan * 0.58;
    let nx =
      preferredNx !== null
        ? clamp(preferredNx, minNx, maxNx)
        : minNx + hashRand(wispSeq * 149 + 19) * (maxNx - minNx);

    if (preferredNx === null) {
      const centerCol = Math.round(nx * (cols - 1));
      const searchRad = Math.max(5, Math.round(cols * 0.04));
      let bestCol = centerCol;
      let bestSurf = domeSurf[centerCol];
      for (let i = Math.max(4, centerCol - searchRad); i <= Math.min(cols - 5, centerCol + searchRad); i += 1) {
        if (domeSurf[i] > bestSurf) {
          bestSurf = domeSurf[i];
          bestCol = i;
        }
      }
      nx = bestCol / Math.max(1, cols - 1);
    }

    const dir = nx < 0.48 ? -1 : nx > 0.52 ? 1 : wispSeq % 2 === 0 ? 1 : -1;
    spawnWispStream(nx, dir, 10 + (wispSeq % 4), 0.90);
  }

  function injectPointerWake(nx, vxNorm, vyNorm, energy) {
    if (energy <= 0.01) return;
    const centerCol = clamp(nx, 0, 1) * (cols - 1);
    const speed = Math.min(3.4, Math.hypot(vxNorm, vyNorm));
    const radius = Math.max(5.0, cols * 0.042);
    const minC = Math.max(0, Math.floor(centerCol - radius * 2.4));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 2.4));
    const impulse = clamp(vyNorm * 0.48 + Math.abs(vxNorm) * 0.36, -1.4, 1.4) * energy;

    for (let i = minC; i <= maxC; i += 1) {
      const dist = (i - centerCol) / radius;
      const w = Math.exp(-dist * dist);
      const dirTerm = (i - centerCol) * clamp(vxNorm, -1.4, 1.4) * 0.085 * w;
      v[i] = clamp(v[i] + (impulse * 0.65 + dirTerm) * w, -2.6, 2.6);
    }
    disturbanceCount += 1;

    const halfSpan = getDomeHalfSpan();
    if (Math.abs(nx - 0.5) <= halfSpan * 0.86 && speed > 0.28 && wisps.length < MAX_WISPS) {
      const dir = Math.abs(vxNorm) > 0.12 ? Math.sign(vxNorm) : nx < 0.5 ? -1 : 1;
      spawnWispStream(nx, dir, 9, 0.96 + Math.min(0.35, speed * 0.12));
    }
  }

  function injectClickSplash(nx) {
    recomputeDomeSurface();
    const halfSpan = getDomeHalfSpan();
    const domeNx = clamp(nx, 0.5 - halfSpan * 0.74, 0.5 + halfSpan * 0.74);
    const centerCol = domeNx * (cols - 1);
    const radius = Math.max(6.0, cols * 0.052);
    const minC = Math.max(0, Math.floor(centerCol - radius * 3.0));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 3.0));

    for (let i = minC; i <= maxC; i += 1) {
      const d = (i - centerCol) / radius;
      const mexicanHat = (1.0 - 1.25 * d * d) * Math.exp(-0.55 * d * d);
      h[i] = clamp(h[i] + mexicanHat * 0.13, -0.24, 0.24);
      v[i] = clamp(v[i] + mexicanHat * 1.25, -2.8, 2.8);
    }
    disturbanceCount += 1;

    spawnWispStream(domeNx - 0.016, -1, 14, 1.12);
    spawnWispStream(domeNx + 0.016, 1, 14, 1.12);
  }

  function step(dt) {
    const safeDt = clamp(dt, 0.001, 0.05);
    simClock += safeDt;

    // 1. Smooth, low-frequency damped shallow-water PDE along the centered solar dome
    const subSteps = 2;
    const subDt = safeDt / subSteps;
    const c2 = 165.0;
    const springK = 6.2;
    const damping = 1.95;

    for (let s = 0; s < subSteps; s += 1) {
      for (let i = 0; i < cols; i += 1) {
        const left = i > 0 ? h[i - 1] : h[i];
        const right = i < cols - 1 ? h[i + 1] : h[i];
        const lap = left + right - 2 * h[i];
        const acc = c2 * lap - springK * h[i] - damping * v[i];
        v[i] += acc * subDt;
      }
      for (let i = 0; i < cols; i += 1) {
        h[i] = clamp(h[i] + v[i] * subDt, -0.24, 0.24);
      }
    }

    recomputeDomeSurface();

    // 2. Gentle periodic coherent micro-dot corona wisps peeling off active dome shoulders
    if (simClock >= nextAmbientWispAt) {
      if (wisps.length < 32) {
        spawnAmbientStream();
      }
      wispSeq += 1;
      nextAmbientWispAt = simClock + 0.85 + hashRand(wispSeq * 67 + 11) * 0.55;
    }

    // 3. Evolve micro-dot wisps fading seamlessly into #06070A space
    for (let i = wisps.length - 1; i >= 0; i -= 1) {
      const w = wisps[i];
      w.age += safeDt;
      w.vx += w.ax * safeDt;
      w.vy += w.ay * safeDt;
      w.x += w.vx * safeDt;
      w.y += w.vy * safeDt;
      w.vx *= Math.exp(-safeDt * 0.72);
      w.vy *= Math.exp(-safeDt * 0.52);

      const limbCeiling = solarLimbReach(clamp(w.x, 0.02, 0.98)) - 0.024;
      if (w.age >= w.maxAge || w.y >= limbCeiling || w.y < 0.02 || w.x < 0.12 || w.x > 0.88) {
        wisps.splice(i, 1);
      }
    }
  }

  function renderDirect(ctx, pointerX, pointerEnergy, pulseVal, pulseOriginX) {
    if (!ctx || pxW < 2 || pxH < 2) return;
    if (atlasDirty || atlasFontPx === 0) {
      rebuildAtlas();
    }

    // Exact #06070A obsidian ground — zero glass tint, zero ribs, zero meniscus boundary
    ctx.globalAlpha = 1;
    ctx.fillStyle = SPACE_BG;
    ctx.fillRect(0, 0, pxW, pxH);

    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const halfACW = atlasCW * 0.5;
    const halfACH = atlasCH * 0.5;
    const denomCols = Math.max(1, cols - 1);
    const halfSpan = getDomeHalfSpan();
    const pulseActive = pulseVal > 0.001 && pulseVal < 0.999;
    const pulseAmp = pulseActive ? Math.pow(Math.max(0, 1 - pulseVal), 1.55) : 0;
    const pulseFront = pulseVal * 0.92;

    let activeCells = 0;
    let focalPeakCells = 0;

    // 1. Pure centered upside-down coherent micro-ASCII Sun mound (strictly #06070A on flanks)
    for (let i = 0; i < cols; i += 1) {
      const surfY = domeSurf[i];
      if (surfY <= 0.008) continue;

      const nx = i / denomCols;
      const u = (nx - 0.5) / halfSpan;
      const absU = Math.abs(u);
      if (absU >= 1.0) continue;

      const horizEnv = Math.pow(Math.exp(-u * u * 1.92), 0.86) * smoothstep(1.0, 0.70, absU);
      const pdeEnergy = clamp(Math.abs(h[i]) * 2.1 + Math.abs(v[i]) * 0.12, 0, 0.28);

      // Subtle interactive pointer & click solar corona radiance strictly inside active glyphs
      const ptrDist = (nx - pointerX) / 0.095;
      const ptrLift = pointerEnergy > 0.005 ? Math.exp(-ptrDist * ptrDist) * pointerEnergy * 0.10 : 0;
      const pulseLift = pulseActive
        ? Math.exp(-Math.pow((Math.abs(nx - pulseOriginX) - pulseFront) / 0.068, 2)) * pulseAmp * 0.18
        : 0;

      const cx = (i + 0.5) * cellW;
      const drawX = Math.round(cx - halfACW);

      for (let r = 0; r < rows; r += 1) {
        const rowY = (r + 0.5) / rows;
        if (rowY > surfY) break;

        const dNorm = clamp(rowY / Math.max(0.025, surfY), 0, 1);
        const vertEnv = Math.pow(Math.max(0, 1.0 - Math.pow(dNorm, 1.38)), 0.86);

        // Coherent low-frequency internal harmonic contour bands (zero noisy static flicker)
        const swellA = Math.sin(u * 4.8 - rowY * 9.2 - simClock * 0.62) * 0.088;
        const swellB = Math.cos(u * 8.2 + rowY * 5.8 + simClock * 0.42) * 0.048;

        const crestLift =
          Math.exp(-Math.pow((dNorm - 0.64) / 0.24, 2)) *
          (0.036 + pdeEnergy * 0.52 + pulseLift * 0.65) *
          horizEnv;

        const rawI = clamp(
          vertEnv * (0.22 + 0.75 * horizEnv) +
            (swellA + swellB) * vertEnv * horizEnv +
            crestLift +
            (pdeEnergy * 0.16 + ptrLift + pulseLift * 0.55) * vertEnv * horizEnv,
          0,
          1,
        );

        // Contrast-shaping curve: deep umber/rust fringes -> burnt-orange body ->
        // warm amber-gold core -> ~4-7% soft warm starlight-ivory focal highlights
        const intensity = Math.pow(rawI, 1.40);
        if (intensity < 0.06) continue;

        const glyphIdx = mapIntensityToGlyphIndex(intensity, i, r, u);
        const colorIdx = mapIntensityToColorIndex(intensity);
        const drawY = Math.round((r + 0.5) * cellH - halfACH);

        ctx.drawImage(
          atlasCanvas,
          glyphIdx * atlasCW,
          colorIdx * atlasCH,
          atlasCW,
          atlasCH,
          drawX,
          drawY,
          atlasCW,
          atlasCH,
        );

        activeCells += 1;
        if (intensity >= 0.88) {
          focalPeakCells += 1;
        }
      }
    }

    // 2. Delicate pinpoint micro-dot corona wisps peeling smoothly off active crests
    for (let k = 0; k < wisps.length; k += 1) {
      const w = wisps[k];
      const progress = clamp(w.age / w.maxAge, 0, 1);
      const limbMargin = solarLimbReach(clamp(w.x, 0.02, 0.98)) - 0.024 - w.y;
      const limbFade = smoothstep(0.0, 0.055, limbMargin);
      const lifeFade = Math.sin(progress * Math.PI);
      const alpha = clamp(lifeFade * limbFade * 0.94, 0, 1);
      if (alpha <= 0.03) continue;

      const drawSize = dotSpriteSize * w.scale;
      const halfDraw = drawSize * 0.5;
      const dx = w.x * pxW - halfDraw;
      const dy = w.y * pxH - halfDraw;

      ctx.globalAlpha = alpha;
      ctx.drawImage(
        dotCanvas,
        w.colorIdx * dotSpriteSize,
        0,
        dotSpriteSize,
        dotSpriteSize,
        dx,
        dy,
        drawSize,
        drawSize,
      );
      activeCells += 1;
    }
    ctx.globalAlpha = 1;

    lastActiveGlyphCells = activeCells;
    lastFocalPeakCells = focalPeakCells;
  }

  // Pre-warm smooth resting dome + seed 2 cohesive shoulder corona wisp ribbons
  recomputeDomeSurface();
  spawnAmbientStream(0.39);
  spawnAmbientStream(0.60);
  for (let i = 0; i < 10; i += 1) {
    step(0.020);
  }

  return {
    resize,
    step,
    renderDirect,
    markFontDirty,
    injectPointerWake,
    injectClickSplash,
    getTelemetry() {
      const centerLimbPx = Math.round(solarLimbReach(0.5) * cssH);
      const edgeLimbPx = Math.round(solarLimbReach(0.0) * cssH);
      const focalPeakRatio =
        lastActiveGlyphCells > 0 ? Number((lastFocalPeakCells / lastActiveGlyphCells).toFixed(4)) : 0;
      return {
        asciiWaterReady: true,
        asciiCols: cols,
        asciiRows: rows,
        cellWidthCss,
        cellHeightCss,
        fontSizeCss,
        asciiDpr: Number(asciiDpr.toFixed(2)),
        activeGlyphCells: lastActiveGlyphCells,
        focalPeakRatio,
        activeDroplets: wisps.length,
        activeWisps: wisps.length,
        totalDropletsSpawned,
        waveEnergy: Number(lastWaveEnergy.toFixed(4)),
        disturbanceCount,
        centerLimbPx,
        edgeLimbPx,
        limbShape: 'semicircular',
      };
    },
  };
}

let activeLease = null;

export function mountSingleLeaseFlutedGlass(canvas, stageEl, initialPresetId = 'solar_sun') {
  if (!canvas || !stageEl) return null;

  if (activeLease) {
    activeLease.destroy();
    activeLease = null;
  }

  const preset = FLUTED_PRESETS[initialPresetId] || FLUTED_PRESETS.solar_sun;
  const state = {
    presetId: preset.id,
    renderMode: preset.renderMode,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    inViewport: true,
    pageVisible: !document.hidden,
  };

  const asciiSim = createMicroAsciiSunSim();
  const ctx = canvas.getContext('2d', { alpha: false });

  const telemetry = {
    activeContexts: 0,
    webglReady: false,
    renderMode: preset.renderMode,
    flutedOverlay: false,
    fluteCount: 0,
    paused: state.reducedMotion,
    presetId: state.presetId,
    pointerEnergy: 0,
    pulseCount: 0,
    pulseProgress: 0,
    ...asciiSim.getTelemetry(),
  };
  window.__flutedGlassState = telemetry;

  if (!ctx) {
    canvas.dataset.fallback = 'css';
    stageEl.dataset.fallback = 'css';
    stageEl.style.setProperty('--fluted-fallback', preset.fallbackGradient);
    return {
      getState: () => ({ ...state, preset }),
      destroy() {},
    };
  }

  let cssW = 1;
  let cssH = 1;
  let lastNow = performance.now();
  let rafId = 0;

  const interaction = {
    targetX: 0.5,
    targetY: 0.5,
    x: 0.5,
    y: 0.5,
    vx: 0,
    vy: 0,
    targetEnergy: 0,
    energy: 0,
    pulse: 0,
    pulseActive: false,
    pulseOriginX: 0.5,
    pulseOriginY: 0.5,
    lastWakeX: null,
    lastWakeAt: 0,
  };

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const displayDpr = window.devicePixelRatio || 1;
    cssW = Math.max(240, rect.width || 1200);
    cssH = Math.max(120, rect.height || 212);
    const { pxW, pxH } = asciiSim.resize(cssW, cssH, displayDpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
  }

  function renderFrame() {
    resize();
    const pulseVal = interaction.pulseActive ? interaction.pulse : 0;
    asciiSim.renderDirect(ctx, interaction.x, interaction.energy, pulseVal, interaction.pulseOriginX);
    telemetry.pointerEnergy = Number(interaction.energy.toFixed(3));
    telemetry.pulseProgress = Number(pulseVal.toFixed(3));
    Object.assign(telemetry, asciiSim.getTelemetry());
  }

  function shouldAnimate() {
    return !state.reducedMotion && state.inViewport && state.pageVisible;
  }

  function tick(now) {
    rafId = 0;
    if (!shouldAnimate()) {
      telemetry.paused = true;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const prevX = interaction.x;
    const prevY = interaction.y;
    const follow = 1 - Math.exp(-dt * 14);
    interaction.x += (interaction.targetX - interaction.x) * follow;
    interaction.y += (interaction.targetY - interaction.y) * follow;
    const instVx = (interaction.x - prevX) / dt;
    const instVy = (interaction.y - prevY) / dt;
    const velBlend = 1 - Math.exp(-dt * 12);
    interaction.vx += (instVx - interaction.vx) * velBlend;
    interaction.vy += (instVy - interaction.vy) * velBlend;
    if (interaction.targetEnergy === 0) {
      interaction.vx *= Math.exp(-dt * 7);
      interaction.vy *= Math.exp(-dt * 7);
    }

    const energyRate = interaction.targetEnergy > interaction.energy ? 9.5 : 3.2;
    interaction.energy += (interaction.targetEnergy - interaction.energy) * (1 - Math.exp(-dt * energyRate));
    if (interaction.energy < 0.002 && interaction.targetEnergy === 0) {
      interaction.energy = 0;
    }

    if (interaction.pulseActive) {
      interaction.pulse += dt / 1.1;
      if (interaction.pulse >= 1) {
        interaction.pulse = 0;
        interaction.pulseActive = false;
      }
    }

    asciiSim.step(dt);
    renderFrame();
    rafId = window.requestAnimationFrame(tick);
  }

  function syncLoop(forceDraw = false) {
    const animate = shouldAnimate();
    telemetry.paused = !animate;
    canvas.dataset.paused = String(!animate);
    if (animate) {
      if (!rafId) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    } else {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (forceDraw) {
        renderFrame();
      }
    }
  }

  const heroEl = stageEl.closest('#hero') || stageEl;

  function updatePointerFromEvent(e) {
    if (state.reducedMotion || !state.inViewport) return;
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const rawNy = (e.clientY - rect.top) / rect.height;
    const now = performance.now();

    if (rawNy >= 0 && rawNy <= 1.06) {
      interaction.targetX = nx;
      interaction.targetY = 1 - clamp(rawNy, 0, 1);
      interaction.targetEnergy = 1;

      const dtWake = Math.max(0.012, (now - interaction.lastWakeAt) / 1000);
      const dxNorm = interaction.lastWakeX !== null ? nx - interaction.lastWakeX : 0;
      const vxNorm = clamp(dxNorm / dtWake, -3.5, 3.5);
      if (Math.abs(dxNorm) > 0.003 || dtWake > 0.06) {
        asciiSim.injectPointerWake(nx, vxNorm, 0.30, 0.88);
        interaction.lastWakeX = nx;
        interaction.lastWakeAt = now;
      }
    } else if (rawNy > 1.06 && rawNy <= 2.05) {
      const prox = Math.max(0, 1 - (rawNy - 1.06) / 0.99);
      interaction.targetX = nx;
      interaction.targetY = 0.08;
      interaction.targetEnergy = prox * 0.36;
      const dtWake = Math.max(0.016, (now - interaction.lastWakeAt) / 1000);
      const dxNorm = interaction.lastWakeX !== null ? nx - interaction.lastWakeX : 0;
      if (Math.abs(dxNorm) > 0.008) {
        asciiSim.injectPointerWake(nx, clamp(dxNorm / dtWake, -1.8, 1.8), 0.12, prox * 0.32);
        interaction.lastWakeX = nx;
        interaction.lastWakeAt = now;
      }
    } else {
      interaction.targetEnergy = 0;
      interaction.lastWakeX = null;
    }
  }

  function onPointerLeaveHero() {
    interaction.targetEnergy = 0;
    interaction.lastWakeX = null;
  }

  function onStagePointerDown(e) {
    if (state.reducedMotion) return;
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = 1 - clamp((e.clientY - rect.top) / rect.height, 0, 1);
    interaction.targetX = nx;
    interaction.targetY = ny;
    interaction.targetEnergy = 1;
    interaction.pulseOriginX = nx;
    interaction.pulseOriginY = ny;
    interaction.pulse = 0.005;
    interaction.pulseActive = true;
    telemetry.pulseCount += 1;
    asciiSim.injectClickSplash(nx);
    syncLoop(false);
  }

  heroEl.addEventListener('pointermove', updatePointerFromEvent, { passive: true });
  heroEl.addEventListener('pointerleave', onPointerLeaveHero, { passive: true });
  stageEl.addEventListener('pointerdown', onStagePointerDown, { passive: true });

  const ro = new ResizeObserver(() => renderFrame());
  ro.observe(stageEl);

  const io = new IntersectionObserver(
    (entries) => {
      state.inViewport = entries.some((entry) => entry.isIntersecting);
      syncLoop(false);
    },
    { threshold: 0.02 },
  );
  io.observe(stageEl);

  const onVisibility = () => {
    state.pageVisible = !document.hidden;
    syncLoop(false);
  };
  document.addEventListener('visibilitychange', onVisibility);

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onReducedMotion = (e) => {
    state.reducedMotion = e.matches;
    if (state.reducedMotion) {
      interaction.energy = 0;
      interaction.targetEnergy = 0;
      interaction.vx = 0;
      interaction.vy = 0;
      interaction.pulse = 0;
      interaction.pulseActive = false;
    }
    syncLoop(true);
  };
  mq.addEventListener('change', onReducedMotion);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeLease === api) {
        asciiSim.markFontDirty();
        renderFrame();
      }
    });
  }

  const api = {
    getState: () => ({ ...state, preset }),
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      heroEl.removeEventListener('pointermove', updatePointerFromEvent);
      heroEl.removeEventListener('pointerleave', onPointerLeaveHero);
      stageEl.removeEventListener('pointerdown', onStagePointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onReducedMotion);
      telemetry.activeContexts = 0;
    },
  };

  activeLease = api;
  renderFrame();
  syncLoop(false);

  return api;
}

export const mountMicroAsciiSun = mountSingleLeaseFlutedGlass;
