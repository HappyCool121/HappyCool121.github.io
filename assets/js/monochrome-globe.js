/**
 * Dark-Mode Starlight Dot- & Ring-Matrix 3D Earth Globe (v5 Solar Dark)
 * Inspired by @cabralorenzo's orthographic dot/ring matrix globe,
 * tuned for obsidian deep space (#06070A) beneath the semicircular solar crown.
 *
 * v5 Solar Dark Upgrade:
 *  - Crisp starlight-white (#EEF2FA) hollow continent rings (○) with subtle warm
 *    solar top-light tint (#FFE6B3) on the upper hemisphere facing the Sun above.
 *  - Silver-slate ocean pinpoint dots (·) giving a crisp 3D spherical disc silhouette.
 *  - 18 blazing concave 4-point star (✦) geographic project landmarks:
 *    obsidian contrast cushion + warm amber radial glow + golden-amber outer ✦
 *    + incandescent pure #FFFFFF inner core ✦ (unmistakably distinct from ○ rings).
 *  - Proximity magnet hover (<= 34px): eases auto-rotation to 0, flares the ✦ star
 *    with 45° diagonal glints & #FFB833 diamond reticle, floats a high-contrast
 *    dark-mode JetBrains Mono callout (`01 · slarp ↘`), and clicking scrolls smoothly.
 *  - Blazing solar gold, bright orange, and white-hot click shockwaves & hover sparkles.
 */

const MASK_W = 240;
const MASK_H = 120;
const GLOBE_PAD_RATIO = 0.032;

// 240×120 equirectangular 1-bit Earth continent landmask (Natural Earth 110m, lat >= -60°)
const EARTH_MASK_B64 =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//AA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB////////4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//3/////gAAL/AAcAAAAfAAAAAAAAAAAAAAAAAO3/8/////+AAAfoAAAAAAAH8AAAAAAAAAAAAAAHEAefwf////+AAAHMAAAAIAAAOAAAAAAAAAAAAAAE/jr/gP////+AAAAAAAAP4AB//8AAfIAAAAAAAAAfEAP/gAD///+AAAAAAAA8AAf//4AACEAAAAAAAAA/+z+/4AB///4AAAAAAABwDj/////wH4AAAgAOAAAZ/48//gB///4AAAADwABwPf////////8AAAB//4/8/8+P/4A///wAAAA/+AADn//////////9+wH/////29/vH+A///AAAAD//5n//v////////////D////////+B/g//wAQAAH//////////////////fP////////+P9Af8AP4AAf7/H///////////////AA////////vB+Af4ADgAA/3////////////////+AH///////8CPcAPwAAAAH/P////////////////+AH///////4APwADgAAAAH/P//////////////z/gAA/QP////8APzAAAAAAAH/D//////////////jgAAAHAB////8AP/gAAAAAMAOD////////////8APgAAA4AAP////wH/gAAAAAOB+P////////////wAPgAABAAAH////+f/8AAAAA3Bp/////////////gAfAAAAAAAT////+f/+AAAAB3n///////////////AOAAAAAAAB///////+AAAAAnv///////////////AMAAAAAAAB///////2AAAAAO////////////////AAAAAAAAAA//////+HgAAAAH////////////////AAAAAAAAAAf/////+HgAAAAD///////////////7AAAAAAAAAAf//////wAAAAAB///z/5/////////wAAAAAAAAAAf/////7AAAAAAB/7/gfz/////////jgAAAAAAAAAf/////gAAAAAA/wc/gHx////////8HgAAAAAAAAAf/////gAAAAAA/xOf//4////////4EAAAAAAAAAAf////+AAAAAAA/Bic//5///////3gGAAAAAAAAAAP////8AAAAAAA/AGM//4///////hwEAAAAAAAAAAP////4AAAAAAA+fkI//////////44cAAAAAAAAAAH////4AAAAAAAP/gCC/////////wz8AAAAAAAAAAB////wAAAAAAAf/gAB/////////4HgAAAAAAAAAAA////gAAAAAAA//8cB/////////4EAAAAAAAAAAAA////AAAAAAAB//////////////4AAAAAAAAAAAAAX/7DAAAAAAAB//////z///////8AAAAAAAAAAAAAb/wBgAAAAAAH//////7///////4AAAAAAAAAAAAAF/gBgAAAAAAP////+/8v//////wAAAAAAAAAAAAAG/gAAAAAAAAP/////f+xv/////oAAAAAAAAAAAAACfgDgAAAAAAf/////P/8D/////IAAAAAAAAAAAAAAfgQ4AAAAAAf/////v/8D//f/4AAAAAAAAAAAAAAAfxwNAAAAAAf/////v/4A/8P+QAAAAAAAAAAAAAAAP7wJwAAAAAf/////n/wA/4P+wAAAAAAAAAAAAAAAD/gAAAAAAAf/////z/gAfgH/AMAAAAAAAAAAAAAAAf8AAAAAAAf/////7+AAfAF/gIAAAAAAAAAAAAAAAD+AAAAAAA//////94AAfAB/gMAAAAAAAAAAAAAAAAeAAAAAAAf//////AAAPAB/gKAAAAAAAAAAAAAAAAMD4AAAAAf/////+cAAPABngFAAAAAAAAAAAAAAAAGX/gAAAAP//////8AAGABCACAAAAAAAAAAAAAAAABv/4AAAAH//////8AAFABgADgAAAAAAAAAAAAAAAAP/8AAAAD//////4AABgAwADAAAAAAAAAAAAAAAAAP//gAAAB/H////4AAAACYDgAAAAAAAAAAAAAAAAAP//wAAAAAA////wAAAADYHgAAAAAAAAAAAAAAAAAP//4AAAAAA////gAAAAB4PgAAAAAAAAAAAAAAAAAf//4AAAAAA///+AAAAAA4/uQAAAAAAAAAAAAAAAA///+AAAAAA///8AAAAAA4fcGAAAAAAAAAAAAAAAA////wAAAAA///8AAAAAAcfcDcAAAAAAAAAAAAAAA////+AAAAAf//4AAAAAAODcr/BAAAAAAAAAAAAAA/////gAAAAP//wAAAAAAGAEAf3AAAAAAAAAAAAAA/////gAAAAP//wAAAAAAD4AAPwAAAAAAAAAAAAAAf////gAAAAP//wAAAAAAAeoAPYAAAAAAAAAAAAAAP////AAAAAH//4AAAAAAAADAAMAAAAAAAAAAAAAAP///+AAAAAH//4AAAAAAAAACAAAAAAAAAAAAAAAAH///+AAAAAP//4IAAAAAAAAHjAAAAAAAAAAAAAAAH///8AAAAAP//4MAAAAAAABvjAAAAAAAAAAAAAAAD///8AAAAAP//48AAAAAAAB/zgAAAAAAAAAAAAAAA///8AAAAAP//x4AAAAAAAH//gAAAAAAAAAAAAAAAf//8AAAAAP//B4AAAAAAAH//wAAAAAAAAAAAAAAAf//4AAAAAH/+B4AAAAAAA///4AAAAAAAAAAAAAAAf//4AAAAAH//BwAAAAAAD///8AIAAAAAAAAAAAAAf//wAAAAAH//BwAAAAAAD///+AAAAAAAAAAAAAAAf/+AAAAAAH/+BwAAAAAAD////AAAAAAAAAAAAAAAf/8AAAAAAD/8AAAAAAAAD////AAAAAAAAAAAAAAA//8AAAAAAD/8AAAAAAAAD////AAAAAAAAAAAAAAA//4AAAAAAB/4AAAAAAAAD////gAAAAAAAAAAAAAA//4AAAAAAA/wAAAAAAAAB////AAAAAAAAAAAAAAA//gAAAAAAA/wAAAAAAAAB/z//AAAAAAAAAAAAAAA//gAAAAAAA/AAAAAAAAAB+A/+AAAAAAAAAAAAAAA/8AAAAAAAAAAAAAAAAAAAgAP+AAQAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAH8AAIAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAD4AAOAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAD/AAAAAAAAAAAAAAAAAAAAAAA4AA8AAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAYAAwAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

const SPARKLE_COLORS = Object.freeze([
  [255, 212, 59],  // Blazing Solar Gold #FFD43B
  [255, 138, 26],  // Bright Solar Orange #FF8A1A
  [255, 255, 255], // White-Hot Flare #FFFFFF
  [255, 184, 51],  // Warm Solar Amber #FFB833
]);

const LAND_BASE_RGB = [238, 242, 250];    // #EEF2FA crisp starlight white
const LAND_SUN_RGB = [255, 230, 179];     // #FFE6B3 warm solar top-light tint
const OCEAN_BASE_RGB = [205, 216, 236];   // #CDD8EC silver-slate ocean dots
const SOLAR_GOLD_RGB = [255, 212, 59];    // #FFD43B
const SOLAR_ORANGE_RGB = [255, 122, 0];   // #FF7A00
const WHITE_HOT_RGB = [255, 255, 255];    // #FFFFFF
const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

// 18 well-separated geographic continental coordinates (min >= 25° pairwise angular separation,
// 18/18 aligned with Earth's continents so 7–11 project beacons are always visible without overlap)
export const PROJECT_GEO_MAP = Object.freeze({
  slarp: { lat: 3.1, lon: 102.0 },
  'fluted-glass': { lat: 35.7, lon: 139.7 },
  iris: { lat: 37.5, lon: -122.2 },
  canvas: { lat: 52.0, lon: -1.5 },
  'design-canvas': { lat: 46.5, lon: 102.0 },
  mur: { lat: -33.0, lon: 149.0 },
  adrouter: { lat: 41.0, lon: -74.0 },
  'chat-on-steroids': { lat: 16.5, lon: 77.0 },
  'audio-mixing': { lat: 19.4, lon: -99.1 },
  swapmemaybe: { lat: 57.0, lon: 42.0 },
  patchpilot: { lat: 14.0, lon: -11.0 },
  houruth: { lat: 67.5, lon: -45.0 },
  convergecart: { lat: -12.0, lon: -75.0 },
  clinicpass: { lat: -2.0, lon: 36.0 },
  mh1201: { lat: -24.5, lon: 121.0 },
  'orbit-core': { lat: 63.0, lon: -152.0 },
  'oanda-mcp': { lat: -31.0, lon: 22.0 },
  hearthside: { lat: -22.5, lon: -47.0 },
});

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

export function buildProjectBeacons(projects = []) {
  return projects.map((project, idx) => {
    const geo =
      project.geo ||
      PROJECT_GEO_MAP[project.id] || {
        lat: ((idx * 37) % 120) - 55,
        lon: ((idx * 137.5) % 360) - 180,
      };
    const latRad = (geo.lat * Math.PI) / 180;
    const lonRad = (geo.lon * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    return {
      idx,
      id: project.id,
      index: project.index || String(idx + 1).padStart(2, '0'),
      label: project.tickerLabel || project.title || project.id,
      project,
      latDeg: geo.lat,
      lonDeg: geo.lon,
      latRad,
      lonRad,
      wx: cosLat * Math.sin(lonRad),
      wy: Math.sin(latRad),
      wz: cosLat * Math.cos(lonRad),
    };
  });
}

export function projectBeaconToScreen(beacon, size, cosP, sinP, cosY, sinY) {
  const x1 = beacon.wx * cosY - beacon.wz * sinY;
  const z1 = beacon.wx * sinY + beacon.wz * cosY;
  const y1 = beacon.wy;

  const sx = x1;
  const sy = y1 * cosP - z1 * sinP;
  const sz = y1 * sinP + z1 * cosP;

  const pad = size * GLOBE_PAD_RATIO;
  const usable = size - pad * 2;
  const px = pad + ((sx + 1) * 0.5) * usable;
  const py = pad + ((-sy + 1) * 0.5) * usable;
  return { px, py, sz };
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

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Draws a razor-sharp geometric 4-point concave astroid star (✦) path.
 */
function drawFourPointStarPath(ctx, cx, cy, outerR, waistRatio = 0.21) {
  const w = outerR * waistRatio;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  ctx.quadraticCurveTo(cx + w, cy - w, cx + outerR, cy);
  ctx.quadraticCurveTo(cx + w, cy + w, cx, cy + outerR);
  ctx.quadraticCurveTo(cx - w, cy + w, cx - outerR, cy);
  ctx.quadraticCurveTo(cx - w, cy - w, cx, cy - outerR);
  ctx.closePath();
}

/**
 * Pure frame renderer usable both in the live Hero and in OG card generation.
 */
export function drawMonochromeGlobeFrame(ctx, size, opts = {}) {
  const gridN = opts.gridN || 43;
  const yaw = typeof opts.yaw === 'number' ? opts.yaw : (96 * Math.PI) / 180;
  const tilt = typeof opts.tilt === 'number' ? opts.tilt : (18 * Math.PI) / 180;
  const sparkleHeat = opts.sparkleHeat || null;
  const sparkleColorIdx = opts.sparkleColorIdx || null;
  const shockwaves = opts.shockwaves && opts.shockwaves.length ? opts.shockwaves : null;
  const beacons = opts.beacons && opts.beacons.length ? opts.beacons : null;
  const hoveredBeaconId = opts.hoveredBeaconId || null;
  const pulseTime = typeof opts.pulseTime === 'number' ? opts.pulseTime : 0;
  const reducedMotion = Boolean(opts.reducedMotion);

  const mask = getEarthLandMask();
  const pad = size * GLOBE_PAD_RATIO;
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
      let waveHotMix = 0;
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
            waveHotMix = smoothstep(0.06, -0.22, signedDiff) * 0.75;
          }
        }
      }

      const isLand = land >= 0.25;
      let rCol;
      let gCol;
      let bCol;
      if (isLand) {
        // Subtle warm solar top-light tint on upper hemisphere facing the Sun above
        const sunTop = clamp(-ny * 0.45, 0, 0.35);
        rCol = Math.round(LAND_BASE_RGB[0] + (LAND_SUN_RGB[0] - LAND_BASE_RGB[0]) * sunTop);
        gCol = Math.round(LAND_BASE_RGB[1] + (LAND_SUN_RGB[1] - LAND_BASE_RGB[1]) * sunTop);
        bCol = Math.round(LAND_BASE_RGB[2] + (LAND_SUN_RGB[2] - LAND_BASE_RGB[2]) * sunTop);
      } else {
        rCol = OCEAN_BASE_RGB[0];
        gCol = OCEAN_BASE_RGB[1];
        bCol = OCEAN_BASE_RGB[2];
      }

      if (heat > 0.01) {
        const cIdx = sparkleColorIdx ? sparkleColorIdx[cellIndex] : cellIndex % SPARKLE_COLORS.length;
        const accent = SPARKLE_COLORS[cIdx];
        const mix = Math.min(1, heat * 0.94);
        rCol = Math.round(rCol + (accent[0] - rCol) * mix);
        gCol = Math.round(gCol + (accent[1] - gCol) * mix);
        bCol = Math.round(bCol + (accent[2] - bCol) * mix);
      }

      if (waveIntensity > 0.015) {
        const wr = SOLAR_GOLD_RGB[0] + (SOLAR_ORANGE_RGB[0] - SOLAR_GOLD_RGB[0]) * waveHotMix;
        const wg = SOLAR_GOLD_RGB[1] + (SOLAR_ORANGE_RGB[1] - SOLAR_GOLD_RGB[1]) * waveHotMix;
        const wb = SOLAR_GOLD_RGB[2] + (SOLAR_ORANGE_RGB[2] - SOLAR_GOLD_RGB[2]) * waveHotMix;
        const wMix = Math.min(1, waveIntensity * 0.96);
        rCol = Math.round(rCol + (wr - rCol) * wMix);
        gCol = Math.round(gCol + (wg - gCol) * wMix);
        bCol = Math.round(bCol + (wb - bCol) * wMix);
        if (waveIntensity > 0.72) {
          const whiteBoost = (waveIntensity - 0.72) * 2.4;
          rCol = Math.round(rCol + (WHITE_HOT_RGB[0] - rCol) * clamp(whiteBoost, 0, 0.75));
          gCol = Math.round(gCol + (WHITE_HOT_RGB[1] - gCol) * clamp(whiteBoost, 0, 0.75));
          bCol = Math.round(bCol + (WHITE_HOT_RGB[2] - bCol) * clamp(whiteBoost, 0, 0.75));
        }
      }

      if (isLand) {
        landCount += 1;
        const landStrength = Math.min(1, (land - 0.20) / 0.72);
        const swell = 1 + waveIntensity * 0.28;
        const outerR = cellStep * (0.24 + 0.175 * limb * landStrength) * swell;
        const lw = Math.max(1.2, cellStep * (0.145 + 0.068 * limb) * (1 + waveIntensity * 0.14));
        const strokeR = Math.max(0.95, outerR - lw * 0.5);
        const alpha = Math.min(
          1,
          (0.46 + 0.50 * landStrength * Math.pow(nz, 0.30)) + heat * 0.24 + waveIntensity * 0.36,
        );

        ctx.beginPath();
        ctx.arc(px, py, strokeR, 0, Math.PI * 2);
        ctx.lineWidth = lw;
        ctx.strokeStyle = `rgba(${rCol},${gCol},${bCol},${alpha.toFixed(3)})`;
        ctx.stroke();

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
        const alpha = Math.min(1, 0.18 + 0.36 * limb + heat * 0.52 + waveIntensity * 0.62);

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

  // Render 18 Radiant 4-Point Star (✦) Geographic Project Landmarks on front hemisphere
  const projectedVisible = [];
  if (beacons) {
    let activeHoverItem = null;
    for (let i = 0; i < beacons.length; i += 1) {
      const b = beacons[i];
      const proj = projectBeaconToScreen(b, size, cosP, sinP, cosY, sinY);
      if (proj.sz <= 0.06) continue;
      const item = { beacon: b, px: proj.px, py: proj.py, sz: proj.sz };
      projectedVisible.push(item);
      if (hoveredBeaconId && b.id === hoveredBeaconId) {
        activeHoverItem = item;
      }
    }

    projectedVisible.sort((a, b) => a.sz - b.sz);

    // Draw resting 4-point star flares (✦) cleanly separated from ○ continent rings
    for (let i = 0; i < projectedVisible.length; i += 1) {
      const { beacon, px, py, sz } = projectedVisible[i];
      if (activeHoverItem && beacon.id === activeHoverItem.beacon.id) continue;

      const vis = smoothstep(0.06, 0.24, sz);
      const twinkle = reducedMotion ? 0 : Math.sin(pulseTime * 2.4 + beacon.idx * 0.95);
      const scale = clamp(size / 400, 0.78, 1.15);

      // 1. Soft obsidian #06070A contrast cushion so white ○ rings never clutter the star
      const cushionR = 6.0 * scale;
      const cushionGrad = ctx.createRadialGradient(px, py, 0, px, py, cushionR);
      cushionGrad.addColorStop(0, `rgba(6,7,10,${(0.84 * vis).toFixed(3)})`);
      cushionGrad.addColorStop(0.65, `rgba(6,7,10,${(0.55 * vis).toFixed(3)})`);
      cushionGrad.addColorStop(1, 'rgba(6,7,10,0)');
      ctx.beginPath();
      ctx.arc(px, py, cushionR, 0, Math.PI * 2);
      ctx.fillStyle = cushionGrad;
      ctx.fill();

      // 2. Warm glowing amber-gold radial halo
      const glowR = (11.5 + twinkle * 0.8) * scale;
      const glowGrad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
      glowGrad.addColorStop(0, `rgba(255,180,38,${(0.58 * vis).toFixed(3)})`);
      glowGrad.addColorStop(0.45, `rgba(255,122,12,${(0.28 * vis).toFixed(3)})`);
      glowGrad.addColorStop(1, 'rgba(255,96,0,0)');
      ctx.beginPath();
      ctx.arc(px, py, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      // 3. Outer razor-sharp 4-point concave star (✦) in blazing solar gold-amber
      const outerR = (7.1 + twinkle * 0.55) * scale;
      drawFourPointStarPath(ctx, px, py, outerR, 0.20);
      ctx.fillStyle = `rgba(255,204,34,${(0.98 * vis).toFixed(3)})`;
      ctx.fill();

      // 4. Inner concentric pure incandescent #FFFFFF core 4-point star (✦)
      const innerR = (4.0 + twinkle * 0.30) * scale;
      drawFourPointStarPath(ctx, px, py, innerR, 0.22);
      ctx.fillStyle = `rgba(255,255,255,${(1.0 * vis).toFixed(3)})`;
      ctx.fill();
    }

    // Draw active hovered 4-point star flare + 45° glints + #FFB833 diamond reticle + dark-mode callout
    if (activeHoverItem) {
      const { beacon, px, py } = activeHoverItem;
      const scale = clamp(size / 400, 0.82, 1.15);

      ctx.save();
      // Obsidian separation cushion
      const cushionR = 12.0 * scale;
      const cushionGrad = ctx.createRadialGradient(px, py, 0, px, py, cushionR);
      cushionGrad.addColorStop(0, 'rgba(6,7,10,0.92)');
      cushionGrad.addColorStop(0.65, 'rgba(6,7,10,0.68)');
      cushionGrad.addColorStop(1, 'rgba(6,7,10,0)');
      ctx.beginPath();
      ctx.arc(px, py, cushionR, 0, Math.PI * 2);
      ctx.fillStyle = cushionGrad;
      ctx.fill();

      // Radiant golden-amber hover halo
      const haloR = 18.5 * scale;
      const haloGrad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
      haloGrad.addColorStop(0, 'rgba(255,204,51,0.72)');
      haloGrad.addColorStop(0.45, 'rgba(255,132,16,0.34)');
      haloGrad.addColorStop(1, 'rgba(255,96,0,0)');
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fillStyle = haloGrad;
      ctx.fill();

      // Crisp #FFB833 diamond target reticle framing the star
      const retR = 11.4 * scale;
      ctx.beginPath();
      ctx.moveTo(px, py - retR);
      ctx.lineTo(px + retR, py);
      ctx.lineTo(px, py + retR);
      ctx.lineTo(px - retR, py);
      ctx.closePath();
      ctx.lineWidth = 1.15 * scale;
      ctx.strokeStyle = 'rgba(255,184,51,0.88)';
      ctx.stroke();

      // Delicate 45° diagonal golden glint rays
      const diagLen = 5.4 * scale;
      ctx.beginPath();
      ctx.moveTo(px - diagLen, py - diagLen);
      ctx.lineTo(px + diagLen, py + diagLen);
      ctx.moveTo(px + diagLen, py - diagLen);
      ctx.lineTo(px - diagLen, py + diagLen);
      ctx.lineWidth = 0.95 * scale;
      ctx.strokeStyle = 'rgba(255,228,118,0.86)';
      ctx.stroke();

      // Enlarged blazing solar gold outer 4-point star (✦)
      drawFourPointStarPath(ctx, px, py, 10.2 * scale, 0.19);
      ctx.fillStyle = '#FFD43B';
      ctx.fill();

      // Pure incandescent white inner 4-point star core (✦)
      drawFourPointStarPath(ctx, px, py, 5.7 * scale, 0.21);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Floating high-contrast dark-mode JetBrains Mono label: `01 · slarp ↘`
      const fontSize = Math.round(11.5 * clamp(size / 400, 0.88, 1.06) * 2) / 2;
      const idxText = `${beacon.index} · `;
      const nameText = beacon.label;
      const arrowText = ' ↘';

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      ctx.font = `400 ${fontSize}px ${MONO_FONT}`;
      const wIdx = ctx.measureText(idxText).width;
      const wArrow = ctx.measureText(arrowText).width;
      ctx.font = `500 ${fontSize}px ${MONO_FONT}`;
      const wName = ctx.measureText(nameText).width;

      const padX = 9;
      const pillH = Math.round(fontSize + 10);
      const pillW = Math.ceil(wIdx + wName + wArrow + padX * 2);
      const leaderGap = 16 * scale;

      const placeLeft = px + leaderGap + pillW > size - 6;
      const pillX = clamp(
        placeLeft ? px - leaderGap - pillW : px + leaderGap,
        6,
        Math.max(6, size - pillW - 6),
      );
      const pillY = clamp(py - pillH * 0.5, 6, Math.max(6, size - pillH - 6));
      const textMidY = pillY + pillH * 0.5 + 0.5;

      // Delicate solar-amber leader tick connecting diamond reticle to callout
      const tickStartX = placeLeft ? px - retR : px + retR;
      const tickEndX = placeLeft ? pillX + pillW : pillX;
      ctx.beginPath();
      ctx.moveTo(tickStartX, py);
      ctx.lineTo(tickEndX, pillY + pillH * 0.5);
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = 'rgba(255,184,51,0.68)';
      ctx.stroke();

      // Soft borderless #06070A readability halo (0px border, 0px shadow, >14:1 contrast)
      drawRoundedRectPath(ctx, pillX - 2, pillY - 2, pillW + 4, pillH + 4, 5);
      ctx.fillStyle = 'rgba(6,7,10,0.62)';
      ctx.fill();
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 3);
      ctx.fillStyle = 'rgba(6,7,10,0.95)';
      ctx.fill();

      let tx = pillX + padX;
      ctx.font = `400 ${fontSize}px ${MONO_FONT}`;
      ctx.fillStyle = '#FFD43B';
      ctx.fillText(idxText, tx, textMidY);
      tx += wIdx;

      ctx.font = `500 ${fontSize}px ${MONO_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(nameText, tx, textMidY);
      tx += wName;

      ctx.font = `400 ${fontSize}px ${MONO_FONT}`;
      ctx.fillStyle = '#FFD43B';
      ctx.fillText(arrowText, tx, textMidY);

      ctx.restore();
    }
  }

  return { landCount, oceanCount, projectedVisible };
}

export function mountMonochromeGlobe(canvas, options = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;

  const projects = Array.isArray(options.projects) ? options.projects : [];
  const coordEl = options.coordEl || null;
  const onSelectProject = typeof options.onSelectProject === 'function' ? options.onSelectProject : null;
  const beacons = buildProjectBeacons(projects);

  const gridN = 43;
  const totalCells = gridN * gridN;
  const sparkleHeat = new Float32Array(totalCells);
  const sparkleColorIdx = new Uint8Array(totalCells);
  for (let iy = 0; iy < gridN; iy += 1) {
    for (let ix = 0; ix < gridN; ix += 1) {
      sparkleColorIdx[iy * gridN + ix] = Math.floor(cellHash(ix, iy) * SPARKLE_COLORS.length);
    }
  }

  const state = {
    // Initial framing: Asia / India / China / SE Asia / Australia cleanly centered
    yaw: (96 * Math.PI) / 180,
    tilt: (18 * Math.PI) / 180,
    velYaw: 0,
    velTilt: 0,
    autoRotScale: 1,
    pulseTime: 0,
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
    lastHandledTapAt: 0,
    pointerInDisc: false,
    pointerLocalX: null,
    pointerLocalY: null,
    hoveredBeacon: null,
    coordVisible: false,
    coordText: '',
    lastRenderedCoordText: '',
    coordHideTimer: 0,
  };

  const telemetry = {
    ready: true,
    paused: state.reducedMotion,
    yaw: state.yaw,
    tilt: state.tilt,
    gridN,
    landCells: 0,
    oceanCells: 0,
    activeShockwaves: 0,
    totalShockwaves: 0,
    coordText: '',
    coordAlpha: 0,
    beaconCount: beacons.length,
    landmarkShape: 'star4',
    visibleBeacons: [],
    hoveredProjectId: null,
    hoveredProjectLabel: null,
    beaconClickCount: 0,
    lastSelectedProjectId: null,
  };
  window.__monochromeGlobeState = telemetry;

  let cssSize = 400;
  let dpr = 1;
  let rafId = 0;
  let lastNow = performance.now();

  function showCoordDom(text) {
    if (!text) return;
    if (state.coordHideTimer) {
      window.clearTimeout(state.coordHideTimer);
      state.coordHideTimer = 0;
    }
    state.coordText = text;
    state.coordVisible = true;
    telemetry.coordText = text;
    telemetry.coordAlpha = 1;
    if (coordEl) {
      if (state.lastRenderedCoordText !== text) {
        coordEl.innerHTML = `${text}<span class="hero-globe-coord-plus" aria-hidden="true">+</span>`;
        state.lastRenderedCoordText = text;
      }
      coordEl.classList.add('is-visible');
    }
  }

  function scheduleHideCoordDom(immediate = false) {
    if (state.coordHideTimer) {
      window.clearTimeout(state.coordHideTimer);
      state.coordHideTimer = 0;
    }
    const hideNow = () => {
      state.coordVisible = false;
      telemetry.coordAlpha = 0;
      telemetry.coordText = '';
      if (coordEl) {
        coordEl.classList.remove('is-visible');
      }
    };
    if (immediate) {
      hideNow();
    } else {
      state.coordHideTimer = window.setTimeout(() => {
        state.coordHideTimer = 0;
        if (!state.pointerInDisc && !state.dragging) {
          hideNow();
        }
      }, 900);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextSize = Math.max(120, Math.round(Math.min(rect.width || 400, rect.height || rect.width || 400)));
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

  function findNearestBeaconLocal(lx, ly, maxDistPx = 34) {
    if (lx === null || ly === null || !beacons.length) return null;
    const cosP = Math.cos(state.tilt);
    const sinP = Math.sin(state.tilt);
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);

    let best = null;
    let bestDist = maxDistPx;
    for (let i = 0; i < beacons.length; i += 1) {
      const b = beacons[i];
      const proj = projectBeaconToScreen(b, cssSize, cosP, sinP, cosY, sinY);
      if (proj.sz <= 0.10) continue;
      const dist = Math.hypot(proj.px - lx, proj.py - ly);
      // Small hysteresis bonus when keeping the already-hovered beacon steady
      const threshold = state.hoveredBeacon && state.hoveredBeacon.id === b.id ? maxDistPx + 4 : maxDistPx;
      if (dist <= threshold && dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    return best;
  }

  function clientToCanvasLocal(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      lx: ((clientX - rect.left) / rect.width) * cssSize,
      ly: ((clientY - rect.top) / rect.height) * cssSize,
      rect,
    };
  }

  function setHoveredBeacon(beacon) {
    const prevId = state.hoveredBeacon ? state.hoveredBeacon.id : null;
    const nextId = beacon ? beacon.id : null;
    state.hoveredBeacon = beacon;
    telemetry.hoveredProjectId = nextId;
    telemetry.hoveredProjectLabel = beacon ? `${beacon.index} · ${beacon.label}` : null;
    canvas.classList.toggle('is-beacon-hover', Boolean(beacon));
    if (prevId !== nextId) {
      render();
    }
  }

  function render() {
    resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const result = drawMonochromeGlobeFrame(ctx, cssSize, {
      gridN,
      yaw: state.yaw,
      tilt: state.tilt,
      sparkleHeat,
      sparkleColorIdx,
      shockwaves: state.shockwaves,
      beacons,
      hoveredBeaconId: state.hoveredBeacon ? state.hoveredBeacon.id : null,
      pulseTime: state.pulseTime,
      reducedMotion: state.reducedMotion,
    });

    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width ? rect.width / cssSize : 1;
    const scaleY = rect.height ? rect.height / cssSize : 1;

    telemetry.yaw = state.yaw;
    telemetry.tilt = state.tilt;
    telemetry.landCells = result.landCount;
    telemetry.oceanCells = result.oceanCount;
    telemetry.activeShockwaves = state.shockwaves.length;
    telemetry.visibleBeacons = result.projectedVisible
      .filter((item) => item.sz > 0.14)
      .map((item) => ({
        id: item.beacon.id,
        index: item.beacon.index,
        label: item.beacon.label,
        x: Number(item.px.toFixed(1)),
        y: Number(item.py.toFixed(1)),
        clientX: Number((rect.left + item.px * scaleX).toFixed(1)),
        clientY: Number((rect.top + item.py * scaleY).toFixed(1)),
        sz: Number(item.sz.toFixed(3)),
      }));
  }

  function shouldAnimate() {
    if (!state.inViewport || !state.pageVisible) return false;
    if (state.dragging || state.hasActiveSparkles) return true;
    if (state.shockwaves.length > 0) return true;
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
    state.pulseTime += dt;

    // Smoothly ease auto-rotation down to 0 whenever a project beacon is hovered
    const targetAutoScale = state.hoveredBeacon ? 0 : 1;
    const rotEase = targetAutoScale < state.autoRotScale ? 16 : 4.2;
    state.autoRotScale += (targetAutoScale - state.autoRotScale) * (1 - Math.exp(-dt * rotEase));
    if (targetAutoScale === 0 && state.autoRotScale < 0.002) {
      state.autoRotScale = 0;
    }

    if (!state.dragging) {
      state.yaw += state.velYaw * dt;
      state.tilt = Math.max(-1.05, Math.min(1.05, state.tilt + state.velTilt * dt));
      const decay = state.hoveredBeacon ? Math.exp(-dt * 14) : Math.pow(0.91, dt * 60);
      state.velYaw *= decay;
      state.velTilt *= decay;
      if (Math.abs(state.velYaw) < 0.0005) state.velYaw = 0;
      if (Math.abs(state.velTilt) < 0.0005) state.velTilt = 0;

      if (!state.reducedMotion && state.autoRotScale > 0.001) {
        state.yaw -= 0.24 * state.autoRotScale * dt;
      }
    }

    // Re-check proximity if pointer is hovering stationary over rotating globe
    if (!state.dragging && state.pointerLocalX !== null && state.pointerLocalY !== null) {
      const nearest = findNearestBeaconLocal(state.pointerLocalX, state.pointerLocalY, 34);
      if ((nearest ? nearest.id : null) !== (state.hoveredBeacon ? state.hoveredBeacon.id : null)) {
        state.hoveredBeacon = nearest;
        telemetry.hoveredProjectId = nearest ? nearest.id : null;
        telemetry.hoveredProjectLabel = nearest ? `${nearest.index} · ${nearest.label}` : null;
        canvas.classList.toggle('is-beacon-hover', Boolean(nearest));
        if (nearest) {
          showCoordDom(formatGeoCoord(nearest.latRad, nearest.lonRad));
        }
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

    if (state.shockwaves.length > 0) {
      for (let i = state.shockwaves.length - 1; i >= 0; i -= 1) {
        state.shockwaves[i].age += dt;
        if (state.shockwaves[i].age >= state.shockwaves[i].duration) {
          state.shockwaves.splice(i, 1);
        }
      }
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
    const local = clientToCanvasLocal(clientX, clientY);
    if (!local) return;
    const { lx, ly } = local;
    const pad = cssSize * GLOBE_PAD_RATIO;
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
    const local = clientToCanvasLocal(clientX, clientY);
    if (!local) return null;
    const pad = cssSize * GLOBE_PAD_RATIO;
    const usable = cssSize - pad * 2;
    const nx = ((local.lx - pad) / usable) * 2 - 1;
    const ny = ((local.ly - pad) / usable) * 2 - 1;
    return screenDiscToWorld(nx, ny, Math.cos(state.tilt), Math.sin(state.tilt), Math.cos(state.yaw), Math.sin(state.yaw));
  }

  function updatePointerHover(clientX, clientY) {
    const local = clientToCanvasLocal(clientX, clientY);
    if (!local) {
      state.pointerInDisc = false;
      state.pointerLocalX = null;
      state.pointerLocalY = null;
      setHoveredBeacon(null);
      return;
    }
    state.pointerLocalX = local.lx;
    state.pointerLocalY = local.ly;

    const beaconHit = state.dragging ? null : findNearestBeaconLocal(local.lx, local.ly, 34);
    setHoveredBeacon(beaconHit);

    if (beaconHit) {
      state.pointerInDisc = true;
      showCoordDom(formatGeoCoord(beaconHit.latRad, beaconHit.lonRad));
      return;
    }

    const world = clientToWorldPoint(clientX, clientY);
    if (!world) {
      if (state.pointerInDisc) {
        state.pointerInDisc = false;
        scheduleHideCoordDom(false);
      }
      return;
    }

    const lat = Math.asin(clamp(world.wy, -1, 1));
    const lon = Math.atan2(world.wx, world.wz);
    state.pointerInDisc = true;
    showCoordDom(formatGeoCoord(lat, lon));
  }

  function spawnShockwaveAt(clientX, clientY) {
    const now = performance.now();
    if (now - state.lastShockwaveAt < 60) return;
    const world = clientToWorldPoint(clientX, clientY);
    if (!world) return;
    state.lastShockwaveAt = now;

    const lat = Math.asin(clamp(world.wy, -1, 1));
    const lon = Math.atan2(world.wx, world.wz);
    showCoordDom(formatGeoCoord(lat, lon));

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

  function handleCleanTapAt(clientX, clientY) {
    state.lastHandledTapAt = performance.now();
    const local = clientToCanvasLocal(clientX, clientY);
    const hitBeacon =
      state.hoveredBeacon ||
      (local ? findNearestBeaconLocal(local.lx, local.ly, 34) : null);

    if (hitBeacon) {
      telemetry.beaconClickCount += 1;
      telemetry.lastSelectedProjectId = hitBeacon.id;
      showCoordDom(formatGeoCoord(hitBeacon.latRad, hitBeacon.lonRad));
      if (onSelectProject) {
        onSelectProject(hitBeacon.project);
      }
      return;
    }

    spawnShockwaveAt(clientX, clientY);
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

    // Capture hover target before dragging begins
    const local = clientToCanvasLocal(e.clientX, e.clientY);
    if (local) {
      state.pointerLocalX = local.lx;
      state.pointerLocalY = local.ly;
      const preHit = findNearestBeaconLocal(local.lx, local.ly, 34);
      setHoveredBeacon(preHit);
      if (preHit) {
        state.pointerInDisc = true;
        showCoordDom(formatGeoCoord(preHit.latRad, preHit.lonRad));
      } else {
        updatePointerHover(e.clientX, e.clientY);
      }
    }

    canvas.classList.add('is-grabbing');
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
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

      if (state.dragDist >= 6 && state.hoveredBeacon) {
        setHoveredBeacon(null);
      }

      const sensitivity = 0.0082;
      state.yaw -= dx * sensitivity;
      state.tilt = Math.max(-1.05, Math.min(1.05, state.tilt + dy * sensitivity));
      state.velYaw = -dx * sensitivity * 16;
      state.velTilt = dy * sensitivity * 16;

      updatePointerHover(e.clientX, e.clientY);
      energizeNearPointer(e.clientX, e.clientY);
      render();
      return;
    }
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      updatePointerHover(e.clientX, e.clientY);
      energizeNearPointer(e.clientX, e.clientY);
    }
  }

  function endDrag(e) {
    if (!state.dragging || (e && e.pointerId !== state.pointerId)) return;
    const wasCleanTap = e && e.type === 'pointerup' && state.dragDist < 6;
    state.dragging = false;
    state.pointerId = null;
    canvas.classList.remove('is-grabbing');
    if (wasCleanTap) {
      handleCleanTapAt(e.clientX, e.clientY);
    }
    if (e && e.pointerType !== 'mouse') {
      state.pointerInDisc = false;
      state.pointerLocalX = null;
      state.pointerLocalY = null;
      setHoveredBeacon(null);
      scheduleHideCoordDom(false);
    }
    ensureLoop();
  }

  function onPointerLeave() {
    state.pointerInDisc = false;
    state.pointerLocalX = null;
    state.pointerLocalY = null;
    setHoveredBeacon(null);
    scheduleHideCoordDom(false);
    ensureLoop();
  }

  function onSyntheticClick(e) {
    if (state.dragDist >= 6) return;
    if (performance.now() - state.lastHandledTapAt < 120) return;
    handleCleanTapAt(e.clientX, e.clientY);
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
      state.velYaw = 0;
      state.velTilt = 0;
      render();
    }
    ensureLoop();
  };
  mq.addEventListener('change', onReducedMotion);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => render());
  }

  // Initial synchronous crisp render
  render();
  ensureLoop();

  return {
    render,
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (state.coordHideTimer) window.clearTimeout(state.coordHideTimer);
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
