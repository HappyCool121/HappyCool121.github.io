/**
 * Monochrome Dot- & Ring-Matrix 3D Earth Globe
 * Inspired by @cabralorenzo's monochrome orthographic dot/ring matrix globe,
 * adapted crisply to #111318 monochrome ink on pure #FFFFFF studio ground.
 *
 * Mechanics:
 *  - Fixed screen-space Cartesian N×N grid (N = 41) clipped to unit sphere disc.
 *  - Authentic 240×120 Natural Earth 110m continent bitmask with bilinear coastline smoothing.
 *  - Ocean cells: crisp pinpoint solid dots tapering toward the spherical limb.
 *  - Land cells: crisp hollow circular rings (○) with open #FFFFFF interior.
 *  - Calm auto-rotation, pointer drag with inertial momentum, and fleeting chromatic
 *    sparkle accents near the pointer decaying smoothly back to monochrome over ~450ms.
 *  - Pauses automatically when offscreen, document.hidden, or prefers-reduced-motion: reduce
 *    (remains manually draggable even when reduced-motion is active).
 */

const MASK_W = 240;
const MASK_H = 120;

// 240×120 equirectangular 1-bit Earth continent landmask (Natural Earth 110m, lat >= -60°)
const EARTH_MASK_B64 =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//AA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB////////4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//3/////gAAL/AAcAAAAfAAAAAAAAAAAAAAAAAO3/8/////+AAAfoAAAAAAAH8AAAAAAAAAAAAAAHEAefwf////+AAAHMAAAAIAAAOAAAAAAAAAAAAAAE/jr/gP////+AAAAAAAAP4AB//8AAfIAAAAAAAAAfEAP/gAD///+AAAAAAAA8AAf//4AACEAAAAAAAAA/+z+/4AB///4AAAAAAABwDj/////wH4AAAgAOAAAZ/48//gB///4AAAADwABwPf////////8AAAB//4/8/8+P/4A///wAAAA/+AADn//////////9+wH/////29/vH+A///AAAAD//5n//v////////////D////////+B/g//wAQAAH//////////////////fP////////+P9Af8AP4AAf7/H///////////////AA////////vB+Af4ADgAA/3////////////////+AH///////8CPcAPwAAAAH/P////////////////+AH///////4APwADgAAAAH/P//////////////z/gAA/QP////8APzAAAAAAAH/D//////////////jgAAAHAB////8AP/gAAAAAMAOD////////////8APgAAA4AAP////wH/gAAAAAOB+P////////////wAPgAABAAAH////+f/8AAAAA3Bp/////////////gAfAAAAAAAT////+f/+AAAAB3n///////////////AOAAAAAAAB///////+AAAAAnv///////////////AMAAAAAAAB///////2AAAAAO////////////////AAAAAAAAAA//////+HgAAAAH////////////////AAAAAAAAAAf/////+HgAAAAD///////////////7AAAAAAAAAAf//////wAAAAAB///z/5/////////wAAAAAAAAAAf/////7AAAAAAB/7/gfz/////////jgAAAAAAAAAf/////gAAAAAA/wc/gHx////////8HgAAAAAAAAAf/////gAAAAAA/xOf//4////////4EAAAAAAAAAAf////+AAAAAAA/Bic//5///////3gGAAAAAAAAAAP////8AAAAAAA/AGM//4///////hwEAAAAAAAAAAP////4AAAAAAA+fkI//////////44cAAAAAAAAAAH////4AAAAAAAP/gCC/////////wz8AAAAAAAAAAB////wAAAAAAAf/gAB/////////4HgAAAAAAAAAAA////gAAAAAAA//8cB/////////4EAAAAAAAAAAAA////AAAAAAAB//////////////4AAAAAAAAAAAAAX/7DAAAAAAAB//////z///////8AAAAAAAAAAAAAb/wBgAAAAAAH//////7///////4AAAAAAAAAAAAAF/gBgAAAAAAP////+/8v//////wAAAAAAAAAAAAAG/gAAAAAAAAP/////f+xv/////oAAAAAAAAAAAAACfgDgAAAAAAf/////P/8D/////IAAAAAAAAAAAAAAfgQ4AAAAAAf/////v/8D//f/4AAAAAAAAAAAAAAAfxwNAAAAAAf/////v/4A/8P+QAAAAAAAAAAAAAAAP7wJwAAAAAf/////n/wA/4P+wAAAAAAAAAAAAAAAD/gAAAAAAAf/////z/gAfgH/AMAAAAAAAAAAAAAAAf8AAAAAAAf/////7+AAfAF/gIAAAAAAAAAAAAAAAD+AAAAAAA//////94AAfAB/gMAAAAAAAAAAAAAAAAeAAAAAAAf//////AAAPAB/gKAAAAAAAAAAAAAAAAMD4AAAAAf/////+cAAPABngFAAAAAAAAAAAAAAAAGX/gAAAAP//////8AAGABCACAAAAAAAAAAAAAAAABv/4AAAAH//////8AAFABgADgAAAAAAAAAAAAAAAAP/8AAAAD//////4AABgAwADAAAAAAAAAAAAAAAAAP//gAAAB/H////4AAAACYDgAAAAAAAAAAAAAAAAAP//wAAAAAA////wAAAADYHgAAAAAAAAAAAAAAAAAP//4AAAAAA////gAAAAB4PgAAAAAAAAAAAAAAAAAf//4AAAAAA///+AAAAAA4/uQAAAAAAAAAAAAAAAA///+AAAAAA///8AAAAAA4fcGAAAAAAAAAAAAAAAA////wAAAAA///8AAAAAAcfcDcAAAAAAAAAAAAAAA////+AAAAAf//4AAAAAAODcr/BAAAAAAAAAAAAAA/////gAAAAP//wAAAAAAGAEAf3AAAAAAAAAAAAAA/////gAAAAP//wAAAAAAD4AAPwAAAAAAAAAAAAAAf////gAAAAP//wAAAAAAAeoAPYAAAAAAAAAAAAAAP////AAAAAH//4AAAAAAAADAAMAAAAAAAAAAAAAAP///+AAAAAH//4AAAAAAAAACAAAAAAAAAAAAAAAAH///+AAAAAP//4IAAAAAAAAHjAAAAAAAAAAAAAAAH///8AAAAAP//4MAAAAAAABvjAAAAAAAAAAAAAAAD///8AAAAAP//48AAAAAAAB/zgAAAAAAAAAAAAAAA///8AAAAAP//x4AAAAAAAH//gAAAAAAAAAAAAAAAf//8AAAAAP//B4AAAAAAAH//wAAAAAAAAAAAAAAAf//4AAAAAH/+B4AAAAAAA///4AAAAAAAAAAAAAAAf//4AAAAAH//BwAAAAAAD///8AIAAAAAAAAAAAAAf//wAAAAAH//BwAAAAAAD///+AAAAAAAAAAAAAAAf/+AAAAAAH/+BwAAAAAAD////AAAAAAAAAAAAAAAf/8AAAAAAD/8AAAAAAAAD////AAAAAAAAAAAAAAA//8AAAAAAD/8AAAAAAAAD////AAAAAAAAAAAAAAA//4AAAAAAB/4AAAAAAAAD////gAAAAAAAAAAAAAA//4AAAAAAA/wAAAAAAAAB////AAAAAAAAAAAAAAA//gAAAAAAA/wAAAAAAAAB/z//AAAAAAAAAAAAAAA//gAAAAAAA/AAAAAAAAAB+A/+AAAAAAAAAAAAAAA/8AAAAAAAAAAAAAAAAAAAgAP+AAQAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAH8AAIAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAD4AAOAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAD/AAAAAAAAAAAAAAAAAAAAAAA4AA8AAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAYAAwAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

const SPARKLE_COLORS = Object.freeze([
  [34, 51, 255],   // Klein blue #2233FF
  [14, 165, 233],  // Cyan #0EA5E9
  [236, 72, 153],  // Orchid #EC4899
  [245, 158, 11],  // Amber #F59E0B
]);

const BASE_INK = [17, 19, 24]; // #111318
const KLEIN_RGB = [34, 51, 255]; // #2233FF
const ORCHID_RGB = [217, 70, 239]; // #D946EF
const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function screenDiscToWorld(nx, ny, cosP, sinP, cosY, sinY) {
  const r2 = nx * nx + ny * ny;
  if (r2 > 0.996) return null;
  const nz = Math.sqrt(Math.max(0.0001, 1 - r2));
  const sx = nx;
  const sy = -ny;
  const sz = nz;

  const y1 = sy * cosP + sz * sinP;
  const z1 = -sy * sinP + sz * cosP;
  const x1 = sx;

  const wx = x1 * cosY + z1 * sinY;
  const wz = -x1 * sinY + z1 * cosY;
  const wy = y1;
  return { wx, wy, wz, nz };
}

function formatGeoCoord(latRad, lonRad) {
  const latDeg = (latRad * 180) / Math.PI;
  const lonDeg = (lonRad * 180) / Math.PI;
  const latStr = `${Math.abs(latDeg).toFixed(1).padStart(4, '0')}°${latDeg >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lonDeg).toFixed(1).padStart(5, '0')}°${lonDeg >= 0 ? 'E' : 'W'}`;
  return `${latStr} · ${lonStr}`;
}

let decodedLandMask = null;

export function getEarthLandMask() {
  if (decodedLandMask) return decodedLandMask;
  const bytes =
    typeof atob === 'function'
      ? Uint8Array.from(atob(EARTH_MASK_B64), (c) => c.charCodeAt(0))
      : Uint8Array.from(Buffer.from(EARTH_MASK_B64, 'base64'));
  const mask = new Uint8Array(MASK_W * MASK_H);
  for (let i = 0; i < mask.length; i += 1) {
    mask[i] = (bytes[i >> 3] >> (7 - (i & 7))) & 1;
  }
  decodedLandMask = mask;
  return mask;
}

function sampleLandBilinear(mask, lat, lon) {
  const u = ((lon / (Math.PI * 2) + 0.5) * MASK_W) - 0.5;
  const v = ((0.5 - lat / Math.PI) * MASK_H) - 0.5;

  const c0 = ((Math.floor(u) % MASK_W) + MASK_W) % MASK_W;
  const c1 = (c0 + 1) % MASK_W;
  const r0 = Math.max(0, Math.min(MASK_H - 1, Math.floor(v)));
  const r1 = Math.max(0, Math.min(MASK_H - 1, r0 + 1));

  const fu = u - Math.floor(u);
  const fv = Math.max(0, Math.min(1, v - Math.floor(v)));

  const m00 = mask[r0 * MASK_W + c0];
  const m10 = mask[r0 * MASK_W + c1];
  const m01 = mask[r1 * MASK_W + c0];
  const m11 = mask[r1 * MASK_W + c1];

  const top = m00 + (m10 - m00) * fu;
  const bot = m01 + (m11 - m01) * fu;
  return top + (bot - top) * fv;
}

function cellHash(ix, iy) {
  let n = (ix * 374761393 + iy * 668265263) ^ 0x5bf03635;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Pure frame renderer usable both in the live Hero and in OG card generation.
 */
export function drawMonochromeGlobeFrame(ctx, size, opts = {}) {
  const gridN = opts.gridN || 37;
  const yaw = typeof opts.yaw === 'number' ? opts.yaw : (96 * Math.PI) / 180;
  const tilt = typeof opts.tilt === 'number' ? opts.tilt : (18 * Math.PI) / 180;
  const sparkleHeat = opts.sparkleHeat || null;
  const sparkleColorIdx = opts.sparkleColorIdx || null;
  const shockwaves = opts.shockwaves && opts.shockwaves.length ? opts.shockwaves : null;
  const hoverCoord = opts.hoverCoord || null;

  const mask = getEarthLandMask();
  const pad = size * 0.032;
  const usable = size - pad * 2;
  const cellStep = usable / (gridN - 1);
  const half = (gridN - 1) * 0.5;

  const cosP = Math.cos(tilt);
  const sinP = Math.sin(tilt);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  ctx.clearRect(0, 0, size, size);

  let landCount = 0;
  let oceanCount = 0;

  for (let iy = 0; iy < gridN; iy += 1) {
    const ny = (iy - half) / half;
    const ny2 = ny * ny;
    const py = pad + iy * cellStep;

    for (let ix = 0; ix < gridN; ix += 1) {
      const nx = (ix - half) / half;
      const r2 = nx * nx + ny2;
      if (r2 > 0.996) continue;

      const nz = Math.sqrt(Math.max(0.0001, 1 - r2));
      const limb = Math.pow(nz, 0.55);

      // Inverse orthographic projection -> world coordinates
      const sx = nx;
      const sy = -ny;
      const sz = nz;

      const y1 = sy * cosP + sz * sinP;
      const z1 = -sy * sinP + sz * cosP;
      const x1 = sx;

      const wx = x1 * cosY + z1 * sinY;
      const wz = -x1 * sinY + z1 * cosY;
      const wy = y1;

      const lat = Math.asin(Math.max(-1, Math.min(1, wy)));
      const lon = Math.atan2(wx, wz);

      const land = sampleLandBilinear(mask, lat, lon);
      const px = pad + ix * cellStep;
      const cellIndex = iy * gridN + ix;

      const heat = sparkleHeat ? sparkleHeat[cellIndex] : 0;

      // Evaluate 3D great-circle spherical shockwaves across the globe surface
      let waveIntensity = 0;
      let waveOrchidMix = 0;
      if (shockwaves) {
        for (let s = 0; s < shockwaves.length; s += 1) {
          const sw = shockwaves[s];
          const progress = clamp(sw.age / sw.duration, 0, 1);
          const waveAngle = progress * Math.PI * 1.06;
          const dot = clamp(wx * sw.wx + wy * sw.wy + wz * sw.wz, -1, 1);
          const angle = Math.acos(dot);
          const bandWidth = 0.22 + progress * 0.11;
          const signedDiff = angle - waveAngle;
          const normDiff = signedDiff / bandWidth;
          const fade = Math.pow(1 - progress, 0.72) * smoothstep(0, 0.05, progress + 0.025);
          const env = Math.exp(-normDiff * normDiff) * fade;
          if (env > waveIntensity) {
            waveIntensity = env;
            // Leading edge in crisp Klein blue, inner trailing wake kissed with whisper orchid
            waveOrchidMix = smoothstep(0.06, -0.22, signedDiff) * 0.75;
          }
        }
      }

      let rCol = BASE_INK[0];
      let gCol = BASE_INK[1];
      let bCol = BASE_INK[2];
      if (heat > 0.01) {
        const cIdx = sparkleColorIdx ? sparkleColorIdx[cellIndex] : cellIndex % SPARKLE_COLORS.length;
        const accent = SPARKLE_COLORS[cIdx];
        const mix = Math.min(1, heat * 0.92);
        rCol = Math.round(rCol + (accent[0] - rCol) * mix);
        gCol = Math.round(gCol + (accent[1] - gCol) * mix);
        bCol = Math.round(bCol + (accent[2] - bCol) * mix);
      }

      if (waveIntensity > 0.015) {
        const wr = KLEIN_RGB[0] + (ORCHID_RGB[0] - KLEIN_RGB[0]) * waveOrchidMix;
        const wg = KLEIN_RGB[1] + (ORCHID_RGB[1] - KLEIN_RGB[1]) * waveOrchidMix;
        const wb = KLEIN_RGB[2] + (ORCHID_RGB[2] - KLEIN_RGB[2]) * waveOrchidMix;
        const wMix = Math.min(1, waveIntensity * 0.96);
        rCol = Math.round(rCol + (wr - rCol) * wMix);
        gCol = Math.round(gCol + (wg - gCol) * wMix);
        bCol = Math.round(bCol + (wb - bCol) * wMix);
      }

      if (land >= 0.25) {
        landCount += 1;
        const landStrength = Math.min(1, (land - 0.20) / 0.72);
        const swell = 1 + waveIntensity * 0.28;
        const outerR = cellStep * (0.24 + 0.175 * limb * landStrength) * swell;
        const lw = Math.max(1.2, cellStep * (0.145 + 0.068 * limb) * (1 + waveIntensity * 0.14));
        const strokeR = Math.max(0.95, outerR - lw * 0.5);
        const alpha = Math.min(
          1,
          (0.50 + 0.50 * landStrength * Math.pow(nz, 0.30)) + heat * 0.24 + waveIntensity * 0.36,
        );

        ctx.beginPath();
        ctx.arc(px, py, strokeR, 0, Math.PI * 2);
        ctx.lineWidth = lw;
        ctx.strokeStyle = `rgba(${rCol},${gCol},${bCol},${alpha.toFixed(3)})`;
        ctx.stroke();

        // Momentary inner pinpoint dot (◎) along the expanding great-circle wavefront
        if (waveIntensity > 0.14) {
          const coreR = Math.max(0.75, cellStep * (0.045 + 0.065 * waveIntensity));
          ctx.beginPath();
          ctx.arc(px, py, coreR, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rCol},${gCol},${bCol},${Math.min(1, waveIntensity * 0.92).toFixed(3)})`;
          ctx.fill();
        }
      } else {
        oceanCount += 1;
        const dotR = cellStep * (0.075 + 0.085 * limb + heat * 0.065 + waveIntensity * 0.095);
        const alpha = Math.min(1, 0.22 + 0.34 * limb + heat * 0.55 + waveIntensity * 0.62);

        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rCol},${gCol},${bCol},${alpha.toFixed(3)})`;
        ctx.fill();

        if (waveIntensity > 0.42) {
          ctx.beginPath();
          ctx.arc(px, py, dotR + cellStep * 0.10, 0, Math.PI * 2);
          ctx.lineWidth = 0.85;
          ctx.strokeStyle = `rgba(${rCol},${gCol},${bCol},${((waveIntensity - 0.42) * 0.85).toFixed(3)})`;
          ctx.stroke();
        }
      }
    }
  }

  // Transient whisper coordinate stamp (0 alpha at rest so untouched globe stays 100% pure)
  if (hoverCoord && hoverCoord.alpha > 0.005 && hoverCoord.text) {
    const a = clamp(hoverCoord.alpha, 0, 1);
    ctx.save();
    ctx.font = `400 10px ${MONO_FONT}`;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    const baseY = size - 2;
    const plusX = size - 2;
    ctx.fillStyle = `rgba(${KLEIN_RGB[0]},${KLEIN_RGB[1]},${KLEIN_RGB[2]},${(a * 0.78).toFixed(3)})`;
    ctx.fillText('+', plusX, baseY);
    ctx.fillStyle = `rgba(138,147,164,${(a * 0.9).toFixed(3)})`;
    ctx.fillText(`${hoverCoord.text}  `, plusX - 8, baseY);
    ctx.restore();
  }

  return { landCount, oceanCount };
}

export function mountMonochromeGlobe(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;

  const gridN = 37;
  const totalCells = gridN * gridN;
  const sparkleHeat = new Float32Array(totalCells);
  const sparkleColorIdx = new Uint8Array(totalCells);
  for (let iy = 0; iy < gridN; iy += 1) {
    for (let ix = 0; ix < gridN; ix += 1) {
      sparkleColorIdx[iy * gridN + ix] = Math.floor(cellHash(ix, iy) * SPARKLE_COLORS.length);
    }
  }

  const state = {
    // Initial framing: Asia / India / China / SE Asia / Australia cleanly centered like reference 00:00
    yaw: (96 * Math.PI) / 180,
    tilt: (18 * Math.PI) / 180,
    velYaw: 0,
    velTilt: 0,
    dragging: false,
    pointerId: null,
    downX: 0,
    downY: 0,
    dragDist: 0,
    lastX: 0,
    lastY: 0,
    inViewport: true,
    pageVisible: !document.hidden,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    hasActiveSparkles: false,
    shockwaves: [],
    lastShockwaveAt: 0,
    pointerInDisc: false,
    coordAlpha: 0,
    coordText: '',
  };

  const telemetry = {
    ready: true,
    paused: state.reducedMotion,
    yaw: state.yaw,
    tilt: state.tilt,
    landCells: 0,
    oceanCells: 0,
    activeShockwaves: 0,
    totalShockwaves: 0,
    coordText: '',
    coordAlpha: 0,
  };
  window.__monochromeGlobeState = telemetry;

  let cssSize = 300;
  let dpr = 1;
  let rafId = 0;
  let lastNow = performance.now();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextSize = Math.max(120, Math.round(Math.min(rect.width || 300, rect.height || rect.width || 300)));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      nextSize === cssSize &&
      nextDpr === dpr &&
      canvas.width === Math.round(nextSize * nextDpr)
    ) {
      return;
    }
    cssSize = nextSize;
    dpr = nextDpr;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
  }

  function render() {
    resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const counts = drawMonochromeGlobeFrame(ctx, cssSize, {
      gridN,
      yaw: state.yaw,
      tilt: state.tilt,
      sparkleHeat,
      sparkleColorIdx,
      shockwaves: state.shockwaves,
      hoverCoord:
        state.coordAlpha > 0.005
          ? { text: state.coordText, alpha: state.coordAlpha }
          : null,
    });
    telemetry.yaw = state.yaw;
    telemetry.tilt = state.tilt;
    telemetry.landCells = counts.landCount;
    telemetry.oceanCells = counts.oceanCount;
    telemetry.activeShockwaves = state.shockwaves.length;
    telemetry.coordText = state.coordAlpha > 0.005 ? state.coordText : '';
    telemetry.coordAlpha = Number(state.coordAlpha.toFixed(3));
  }

  function shouldAnimate() {
    if (!state.inViewport || !state.pageVisible) return false;
    if (state.dragging || state.hasActiveSparkles) return true;
    if (state.shockwaves.length > 0 || state.coordAlpha > 0.005 || state.pointerInDisc) return true;
    if (Math.abs(state.velYaw) > 0.0005 || Math.abs(state.velTilt) > 0.0005) return true;
    return !state.reducedMotion;
  }

  function tick(now) {
    rafId = 0;
    if (!shouldAnimate()) {
      telemetry.paused = true;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (!state.dragging) {
      // Smooth inertial momentum decay
      state.yaw += state.velYaw * dt;
      state.tilt = Math.max(-1.05, Math.min(1.05, state.tilt + state.velTilt * dt));
      const decay = Math.pow(0.91, dt * 60);
      state.velYaw *= decay;
      state.velTilt *= decay;
      if (Math.abs(state.velYaw) < 0.0005) state.velYaw = 0;
      if (Math.abs(state.velTilt) < 0.0005) state.velTilt = 0;

      // Calm polar auto-rotation when motion is enabled
      if (!state.reducedMotion) {
        state.yaw -= 0.26 * dt;
      }
    }

    // Smooth ~450ms decay on fleeting cursor chromatic sparkles
    let anySparkle = false;
    const sparkleDrop = dt / 0.45;
    for (let i = 0; i < totalCells; i += 1) {
      if (sparkleHeat[i] > 0) {
        const next = sparkleHeat[i] - sparkleDrop;
        if (next > 0.005) {
          sparkleHeat[i] = next;
          anySparkle = true;
        } else {
          sparkleHeat[i] = 0;
        }
      }
    }
    state.hasActiveSparkles = anySparkle;

    // Advance great-circle spherical shockwaves (~1.25s radial expansion)
    if (state.shockwaves.length > 0) {
      for (let i = state.shockwaves.length - 1; i >= 0; i -= 1) {
        state.shockwaves[i].age += dt;
        if (state.shockwaves[i].age >= state.shockwaves[i].duration) {
          state.shockwaves.splice(i, 1);
        }
      }
    }

    // Smoothly fade transient whisper coordinate stamp (in ~140ms, out ~800ms)
    if (state.pointerInDisc) {
      state.coordAlpha = Math.min(1, state.coordAlpha + dt / 0.14);
    } else if (state.coordAlpha > 0) {
      state.coordAlpha = Math.max(0, state.coordAlpha - dt / 0.8);
      if (state.coordAlpha < 0.005) state.coordAlpha = 0;
    }

    render();

    if (shouldAnimate()) {
      telemetry.paused = false;
      rafId = window.requestAnimationFrame(tick);
    } else {
      telemetry.paused = true;
    }
  }

  function ensureLoop() {
    if (shouldAnimate()) {
      telemetry.paused = false;
      if (!rafId) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    } else {
      telemetry.paused = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
  }

  function energizeNearPointer(clientX, clientY) {
    if (state.reducedMotion) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const pad = cssSize * 0.032;
    const usable = cssSize - pad * 2;
    const cellStep = usable / (gridN - 1);
    const gx = (lx - pad) / cellStep;
    const gy = (ly - pad) / cellStep;
    const half = (gridN - 1) * 0.5;

    const minX = Math.max(0, Math.floor(gx - 2));
    const maxX = Math.min(gridN - 1, Math.ceil(gx + 2));
    const minY = Math.max(0, Math.floor(gy - 2));
    const maxY = Math.min(gridN - 1, Math.ceil(gy + 2));

    let lit = 0;
    const timeSlot = Math.floor(performance.now() / 160);
    for (let iy = minY; iy <= maxY; iy += 1) {
      for (let ix = minX; ix <= maxX; ix += 1) {
        const nx = (ix - half) / half;
        const ny = (iy - half) / half;
        if (nx * nx + ny * ny > 0.996) continue;
        const d = Math.hypot(ix - gx, iy - gy);
        if (d > 1.75) continue;
        // Organic sparse selection (~3–6 cells) echoing @cabralorenzo's cursor sparkle
        const h = cellHash(ix + timeSlot * 7, iy + timeSlot * 13);
        if (d < 0.75 || h > 0.42) {
          const idx = iy * gridN + ix;
          const boost = Math.max(0.35, 1 - d / 1.9);
          if (boost > sparkleHeat[idx]) {
            sparkleHeat[idx] = boost;
            sparkleColorIdx[idx] = Math.floor(h * SPARKLE_COLORS.length) % SPARKLE_COLORS.length;
          }
          lit += 1;
        }
      }
    }
    if (lit > 0) {
      state.hasActiveSparkles = true;
      ensureLoop();
    }
  }

  function clientToWorldPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const lx = ((clientX - rect.left) / rect.width) * cssSize;
    const ly = ((clientY - rect.top) / rect.height) * cssSize;
    const pad = cssSize * 0.032;
    const usable = cssSize - pad * 2;
    const nx = ((lx - pad) / usable) * 2 - 1;
    const ny = ((ly - pad) / usable) * 2 - 1;
    return screenDiscToWorld(nx, ny, Math.cos(state.tilt), Math.sin(state.tilt), Math.cos(state.yaw), Math.sin(state.yaw));
  }

  function updateHoverCoordinate(clientX, clientY) {
    const world = clientToWorldPoint(clientX, clientY);
    if (!world) {
      state.pointerInDisc = false;
      return;
    }
    const lat = Math.asin(clamp(world.wy, -1, 1));
    const lon = Math.atan2(world.wx, world.wz);
    state.coordText = formatGeoCoord(lat, lon);
    state.pointerInDisc = true;
    ensureLoop();
  }

  function spawnShockwaveAt(clientX, clientY) {
    const now = performance.now();
    if (now - state.lastShockwaveAt < 60) return;
    const world = clientToWorldPoint(clientX, clientY);
    if (!world) return;
    state.lastShockwaveAt = now;

    // Also refresh coordinate readout on tap/click
    const lat = Math.asin(clamp(world.wy, -1, 1));
    const lon = Math.atan2(world.wx, world.wz);
    state.coordText = formatGeoCoord(lat, lon);
    state.coordAlpha = Math.max(state.coordAlpha, 0.92);

    if (!state.reducedMotion) {
      state.shockwaves.push({
        wx: world.wx,
        wy: world.wy,
        wz: world.wz,
        age: 0.015,
        duration: 1.25,
      });
      if (state.shockwaves.length > 4) state.shockwaves.shift();
      telemetry.totalShockwaves += 1;
      render();
      ensureLoop();
    } else {
      telemetry.totalShockwaves += 1;
    }
  }

  function onPointerDown(e) {
    state.dragging = true;
    state.pointerId = e.pointerId;
    state.downX = e.clientX;
    state.downY = e.clientY;
    state.dragDist = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.velYaw = 0;
    state.velTilt = 0;
    updateHoverCoordinate(e.clientX, e.clientY);
    canvas.classList.add('is-grabbing');
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    ensureLoop();
  }

  function onPointerMove(e) {
    if (state.dragging && e.pointerId === state.pointerId) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.dragDist = Math.max(state.dragDist, Math.hypot(e.clientX - state.downX, e.clientY - state.downY));

      const sensitivity = 0.0085;
      state.yaw -= dx * sensitivity;
      state.tilt = Math.max(-1.05, Math.min(1.05, state.tilt + dy * sensitivity));
      state.velYaw = -dx * sensitivity * 16;
      state.velTilt = dy * sensitivity * 16;

      updateHoverCoordinate(e.clientX, e.clientY);
      energizeNearPointer(e.clientX, e.clientY);
      render();
      return;
    }
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      updateHoverCoordinate(e.clientX, e.clientY);
      energizeNearPointer(e.clientX, e.clientY);
    }
  }

  function endDrag(e) {
    if (!state.dragging || (e && e.pointerId !== state.pointerId)) return;
    const wasCleanTap = e && e.type === 'pointerup' && state.dragDist < 5;
    state.dragging = false;
    state.pointerId = null;
    canvas.classList.remove('is-grabbing');
    if (wasCleanTap) {
      spawnShockwaveAt(e.clientX, e.clientY);
    }
    if (e && e.pointerType !== 'mouse') {
      state.pointerInDisc = false;
    }
    ensureLoop();
  }

  function onPointerLeave() {
    state.pointerInDisc = false;
    ensureLoop();
  }

  function onSyntheticClick(e) {
    if (state.dragDist >= 5) return;
    spawnShockwaveAt(e.clientX, e.clientY);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('click', onSyntheticClick);

  const ro = new ResizeObserver(() => render());
  ro.observe(canvas);

  const io = new IntersectionObserver(
    (entries) => {
      state.inViewport = entries.some((entry) => entry.isIntersecting);
      ensureLoop();
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  const onVisibility = () => {
    state.pageVisible = !document.hidden;
    ensureLoop();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onReducedMotion = (e) => {
    state.reducedMotion = e.matches;
    if (state.reducedMotion) {
      sparkleHeat.fill(0);
      state.hasActiveSparkles = false;
      state.shockwaves.length = 0;
      state.pointerInDisc = false;
      state.coordAlpha = 0;
      state.velYaw = 0;
      state.velTilt = 0;
      render();
    }
    ensureLoop();
  };
  mq.addEventListener('change', onReducedMotion);

  // Initial synchronous crisp render
  render();
  ensureLoop();

  return {
    render,
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onReducedMotion);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endDrag);
      canvas.removeEventListener('pointercancel', endDrag);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onSyntheticClick);
    },
  };
}
