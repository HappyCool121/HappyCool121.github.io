/**
 * Real-Time 60 FPS WebGL2 + GLSL Volumetric Raymarched "Pillars of Creation" Cube (v7)
 * Inspired by Denys Bondartsov's (@ZimOby) procedural volumetric Pillars of Creation
 * sculpture and Hubble M16 Eagle Nebula radiative transfer.
 *
 * Architecture:
 *  1. Unpacks a compact 2048x2048 (16x8 per half) opaque lossless RGB24 (IHDR color_type=2,
 *     zero alpha channel) slice atlas (assets/img/pillars-volume.png) into a hardware WebGL2
 *     TEXTURE_3D (128x128x128, trilinear LINEAR, CLAMP_TO_EDGE): top half RGB -> (dust, uv_rim,
 *     O III cyan gas) and bottom half R -> warm rust/copper scatter. Eliminating the PNG alpha
 *     channel guarantees Safari/WebKit CoreGraphics can never premultiply-zero the O III B channel.
 *  2. Front-to-back Beer-Lambert volumetric raymarching inside [-0.5, +0.5]^3 with spatial
 *     interleaved gradient noise ray-start jitter (zero wood-grain slice banding), sub-voxel
 *     micro-filament modulation, 3D click shockwave light ripples, and smooth alpha compositing
 *     directly onto obsidian space #06070A with zero rectangular canvas seam.
 *  3. Synchronized 2x DPR 2D Retina HUD overlay sharing the exact camera basis for:
 *     - Outer convex-hull silhouette polygon of the rotating bounding cube (1px hairline white,
 *       brightened corner brackets, outward subdivision tick marks, JetBrains Mono X/Y/Z 1/2 labels)
 *     - ~220 dust-occluded 3D background stars + delicate Hubble diffraction stars
 *     - 14 curated clickable ✦ (star4) 3D project landmarks with depth attenuation, proximity
 *       hover callouts, mobile auto-highlighting during orbit, corner 3D coordinate readout,
 *       keyboard navigation, and smooth scrolling.
 *  4. Strict GPU lifecycle: pauses rAF immediately when scrolled offscreen (IntersectionObserver),
 *     when document.hidden, or under prefers-reduced-motion: reduce (rendering a crisp static frame
 *     and updating on demand if dragged or focused).
 */

const VOL_N = 128;
const TILES_X = 16;
const TILES_Y = 8;
const OCC_N = 32;

export const CAM_DIST = 3.45;
export const FOV_DEG = 36;
export const TAN_HALF_FOV = Math.tan((FOV_DEG * Math.PI) / 360);
export const REST_YAW = Math.PI / 4; // 45 deg isometric
export const REST_TILT = (32.4 * Math.PI) / 180; // Iconic vertical-sided hexagon framing

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// 14 curated, non-overlapping 3D (x, y, z) coordinates inside [-0.36, +0.36] radius
// Distributed evenly in azimuth around the Y-axis with staggered heights so a rich variety
// of projects sweep smoothly through the front-center mobile spotlight during 360° orbit.
export const PROJECT_NEBULA_COORDS = Object.freeze({
  slarp: [+0.040, +0.350, -0.287],             // 01 · Iconic crown star above Pillar II anvil cap
  'fluted-glass': [+0.181, +0.130, +0.201],    // 02 · Bright front-central cleft star
  iris: [-0.358, +0.200, +0.038],              // 03 · Upper-left cyan cavity near Pillar I
  'design-canvas': [+0.359, -0.020, -0.025],   // 04 · Iconic bright star beside Pillar III flank
  mur: [-0.116, +0.140, -0.319],               // 05 · Upper-center cyan emission plume
  adrouter: [-0.290, -0.090, +0.196],          // 06 · Mid-left misty nebula flank
  'chat-on-steroids': [+0.303, +0.170, -0.175], // 07 · Far-right swirling cyan cloud pocket
  'audio-mixing': [-0.285, +0.200, -0.093],    // 08 · Sunlit mid-column shoulder
  swapmemaybe: [-0.134, +0.140, +0.301],       // 09 · Pillar I crown ionization rim
  patchpilot: [+0.315, +0.050, +0.127],        // 10 · Pillar III upper shoulder
  convergecart: [+0.116, +0.040, +0.319],      // 11 · Canyon pocket between Pillar II & III
  'orbit-core': [-0.012, -0.090, +0.350],      // 12 · Lower foreground dusty ridge
  'oanda-mcp': [-0.252, -0.050, -0.243],       // 13 · Deep rear-left starlight pocket
  hearthside: [+0.196, -0.070, -0.290],        // 14 · Quiet lower nebula floor
});

// Unit cube [-0.5, +0.5]^3 vertices, faces & edges for exact convex-hull silhouette rendering
const CUBE_VERTS = Object.freeze([
  [-0.5, -0.5, -0.5], // 0
  [+0.5, -0.5, -0.5], // 1
  [+0.5, +0.5, -0.5], // 2
  [-0.5, +0.5, -0.5], // 3
  [-0.5, -0.5, +0.5], // 4
  [+0.5, -0.5, +0.5], // 5
  [+0.5, +0.5, +0.5], // 6
  [-0.5, +0.5, +0.5], // 7
]);

// Face normals: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z, 5:-Z
const CUBE_FACE_NORMALS = Object.freeze([
  [+1, 0, 0],
  [-1, 0, 0],
  [0, +1, 0],
  [0, -1, 0],
  [0, 0, +1],
  [0, 0, -1],
]);

// 12 edges with their 2 adjacent face indices & crisp coordinate axis labels (matching reference cube)
const CUBE_EDGES = Object.freeze([
  { a: 0, b: 1, f1: 3, f2: 5, label: '-X 1/2' },
  { a: 3, b: 2, f1: 2, f2: 5, label: 'X 1/2' },
  { a: 4, b: 5, f1: 3, f2: 4, label: 'X 1/2' },
  { a: 7, b: 6, f1: 2, f2: 4, label: '-X 1/2' },
  { a: 0, b: 3, f1: 1, f2: 5, label: '-Y 1/2' },
  { a: 1, b: 2, f1: 0, f2: 5, label: '-Y 1/2' },
  { a: 4, b: 7, f1: 1, f2: 4, label: 'Y 1/2' },
  { a: 5, b: 6, f1: 0, f2: 4, label: 'Y 1/2' },
  { a: 0, b: 4, f1: 1, f2: 3, label: '-Z 1/2' },
  { a: 1, b: 5, f1: 0, f2: 3, label: 'Z 1/2' },
  { a: 2, b: 6, f1: 0, f2: 2, label: '-Z 1/2' },
  { a: 3, b: 7, f1: 1, f2: 2, label: 'Z 1/2' },
]);

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Generate deterministic 3D cosmic background starfield inside [-0.485, +0.485]^3
function buildBackgroundStars(count = 275) {
  const rand = seededRand(20260717);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const x = (rand() - 0.5) * 0.96;
    const y = (rand() - 0.5) * 0.96;
    const z = (rand() - 0.5) * 0.96;
    const mag = Math.pow(rand(), 2.65);
    const huePick = rand();
    let rgb;
    if (huePick < 0.40) {
      rgb = [184, 228, 255];
    } else if (huePick < 0.84) {
      rgb = [242, 247, 255];
    } else {
      rgb = [255, 228, 194];
    }
    stars.push({
      x,
      y,
      z,
      radius: 0.36 + mag * 0.92,
      alpha: 0.22 + mag * 0.72,
      phase: rand() * Math.PI * 2,
      hasMiniSpike: mag > 0.86,
      rgb,
    });
  }
  return stars;
}

export function getCameraBasis(yaw, tilt) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  const camPos = [CAM_DIST * ct * sy, CAM_DIST * st, CAM_DIST * ct * cy];
  const fwd = [-ct * sy, -st, -ct * cy];
  const right = [cy, 0, -sy];
  const up = [-st * sy, ct, -st * cy];

  return { camPos, fwd, right, up };
}

export function projectPoint3D(pt, size, cam) {
  const vx = pt[0] - cam.camPos[0];
  const vy = pt[1] - cam.camPos[1];
  const vz = pt[2] - cam.camPos[2];

  const cz = vx * cam.fwd[0] + vy * cam.fwd[1] + vz * cam.fwd[2];
  const cx = vx * cam.right[0] + vy * cam.right[1] + vz * cam.right[2];
  const cy = vx * cam.up[0] + vy * cam.up[1] + vz * cam.up[2];

  const invScale = 1 / Math.max(0.05, cz * TAN_HALF_FOV);
  const ndcX = cx * invScale;
  const ndcY = cy * invScale;

  return {
    px: (ndcX * 0.5 + 0.5) * size,
    py: (-ndcY * 0.5 + 0.5) * size,
    cz,
    ndcX,
    ndcY,
  };
}

export function buildNebulaLandmarks(projects = []) {
  return projects.map((project, idx) => {
    const fallbackAngle = idx * 2.3999632;
    const coords = PROJECT_NEBULA_COORDS[project.id] || [
      Math.cos(fallbackAngle) * 0.34,
      ((idx / Math.max(1, projects.length - 1)) - 0.5) * 0.72,
      Math.sin(fallbackAngle) * 0.34,
    ];
    return {
      idx,
      id: project.id,
      index: project.index || String(idx + 1).padStart(2, '0'),
      label: project.tickerLabel || project.title || project.id,
      project,
      x: coords[0],
      y: coords[1],
      z: coords[2],
      // Iconic Hubble diffraction stars matching key spots in reference frame
      prominent:
        project.id === 'slarp' ||
        project.id === 'fluted-glass' ||
        project.id === 'design-canvas',
    };
  });
}

function formatSpatialCoord(x, y, z, label = '') {
  const fmt = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
  const base = `X ${fmt(x)} · Y ${fmt(y)} · Z ${fmt(z)}`;
  return label ? `${base} · ${label}` : base;
}

function intersectRayBoxJS(ro, rd) {
  let tNear = -Infinity;
  let tFar = Infinity;
  for (let i = 0; i < 3; i += 1) {
    const inv = Math.abs(rd[i]) > 1e-6 ? 1 / rd[i] : 1e6;
    const t0 = (-0.5 - ro[i]) * inv;
    const t1 = (0.5 - ro[i]) * inv;
    const lo = Math.min(t0, t1);
    const hi = Math.max(t0, t1);
    if (lo > tNear) tNear = lo;
    if (hi < tFar) tFar = hi;
  }
  if (tFar <= Math.max(tNear, 0)) return null;
  return [Math.max(tNear, 0), tFar];
}

function sampleDustTransmittance(occGrid, camPos, pt) {
  if (!occGrid) return 0.9;
  const dx = pt[0] - camPos[0];
  const dy = pt[1] - camPos[1];
  const dz = pt[2] - camPos[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-4) return 1.0;
  const rd = [dx / dist, dy / dist, dz / dist];
  const hit = intersectRayBoxJS(camPos, rd);
  if (!hit) return 1.0;

  const tStart = hit[0];
  const tEnd = Math.min(hit[1], dist);
  if (tEnd <= tStart + 0.005) return 1.0;

  const steps = 8;
  const dt = (tEnd - tStart) / steps;
  let tau = 0;
  for (let s = 0; s < steps; s += 1) {
    const t = tStart + (s + 0.5) * dt;
    const ux = clamp(camPos[0] + rd[0] * t + 0.5, 0, 0.9999);
    const uy = clamp(camPos[1] + rd[1] * t + 0.5, 0, 0.9999);
    const uz = clamp(camPos[2] + rd[2] * t + 0.5, 0, 0.9999);
    const ix = Math.floor(ux * OCC_N);
    const iy = Math.floor(uy * OCC_N);
    const iz = Math.floor(uz * OCC_N);
    const dRaw = occGrid[(iz * OCC_N + iy) * OCC_N + ix] / 255;
    const dust = Math.pow(dRaw, 1.39);
    tau += dust * dt * 6.5;
  }
  return Math.exp(-tau);
}

/* ============================================================================
   WEBGL2 SHADERS — VOLUMETRIC RAYMARCHED PILLARS OF CREATION
   ============================================================================ */
const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 vUv;
void main() {
  vUv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 vUv;
out vec4 fragColor;

uniform sampler3D u_volume;
uniform vec3 u_camPos;
uniform vec3 u_camFwd;
uniform vec3 u_camRight;
uniform vec3 u_camUp;
uniform float u_tanHalfFov;
uniform float u_time;
uniform int u_steps;
uniform vec3 u_hoverPos;
uniform float u_hoverStrength;
uniform vec3 u_waveOrigin;
uniform float u_waveRadius;
uniform float u_waveStrength;

// Spatial Interleaved Gradient Noise (eliminates volumetric slice banding without shimmer)
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec2 intersectBox(vec3 ro, vec3 rd) {
  vec3 safeSign = vec3(
    rd.x >= 0.0 ? 1.0 : -1.0,
    rd.y >= 0.0 ? 1.0 : -1.0,
    rd.z >= 0.0 ? 1.0 : -1.0
  );
  vec3 safeRd = safeSign * max(abs(rd), vec3(1e-6));
  vec3 invRd = 1.0 / safeRd;
  vec3 t0 = (-0.5 - ro) * invRd;
  vec3 t1 = ( 0.5 - ro) * invRd;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  float tNear = max(max(tmin.x, tmin.y), tmin.z);
  float tFar  = min(min(tmax.x, tmax.y), tmax.z);
  return vec2(max(tNear, 0.0), tFar);
}

// Fast sub-voxel 3D fibrous micro-detail (adds lacy astronomical texture beyond 128^3 voxels)
float microFilament(vec3 p) {
  vec3 q = p * 28.0;
  float a = sin(q.x + sin(q.y * 1.37 + q.z * 0.83));
  float b = sin(q.y * 1.63 + sin(q.z * 1.29 - q.x * 0.91));
  float c = sin(q.z * 1.81 + sin(q.x * 1.19 + q.y * 1.07));
  float r = 1.0 - abs((a + b + c) * 0.3333);
  return r * r;
}

// Rich deep translucent Hubble O III sapphire-cerulean-cyan ramp (never flat milky white-cyan)
vec3 o3GasColor(float g) {
  vec3 deepSapphire = vec3(0.016, 0.106, 0.220);  // #041B38
  vec3 hubbleTeal   = vec3(0.051, 0.298, 0.490);  // #0D4C7D
  vec3 ceruleanCyan = vec3(0.133, 0.533, 0.745);  // #2288BE
  vec3 crestIce     = vec3(0.424, 0.824, 0.961);  // #6CD2F5 reserved strictly for filament crests & canyon
  vec3 c = mix(deepSapphire, hubbleTeal, smoothstep(0.05, 0.38, g));
  c = mix(c, ceruleanCyan, smoothstep(0.35, 0.74, g));
  c = mix(c, crestIce, smoothstep(0.76, 1.00, g));
  return c;
}

// Photo-evaporative ionized ember-orange -> solar gold -> incandescent ivory-white silhouette rim ramp
vec3 ionizedRimColor(float r) {
  vec3 ember = vec3(0.88, 0.36, 0.11);    // #E05C1C
  vec3 gold  = vec3(0.93, 0.63, 0.28);    // #EDA048
  vec3 warm  = vec3(1.00, 0.886, 0.659);  // #FFE2A8
  vec3 ivory = vec3(1.00, 0.973, 0.922);  // #FFF8EB
  vec3 c = mix(ember, gold, smoothstep(0.08, 0.46, r));
  c = mix(c, warm, smoothstep(0.44, 0.78, r));
  c = mix(c, ivory, smoothstep(0.78, 0.98, r));
  return c;
}

// Primary upper-rear OB starlight vector in object space (normalize(UP_BASIS - 0.32 * FRONT_BASIS))
const vec3 UV_STAR_DIR = vec3(-0.546, 0.646, -0.533);

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(u_camFwd + (ndc.x * u_camRight + ndc.y * u_camUp) * u_tanHalfFov);
  vec2 hit = intersectBox(u_camPos, rd);

  if (hit.y <= hit.x) {
    fragColor = vec4(0.0);
    return;
  }

  float pathLen = hit.y - hit.x;
  float fSteps = float(u_steps);
  float dt = pathLen / fSteps;
  float jitter = ign(gl_FragCoord.xy);
  float t = hit.x + jitter * dt;

  float breath = 1.0 + 0.025 * sin(u_time * 0.9);

  vec3 accumRgb = vec3(0.0);
  float T = 1.0;

  for (int i = 0; i < 80; i += 1) {
    if (i >= u_steps || T < 0.012) break;
    vec3 p = u_camPos + rd * t;
    vec3 uvw = p + 0.5;

    vec4 samp = texture(u_volume, uvw);
    if (samp.r + samp.g + samp.b + samp.a > 0.008) {
      float dust = pow(samp.r, 1.39);
      float rim  = pow(samp.g, 1.32);
      float gas  = pow(samp.b, 1.25);
      float warm = pow(samp.a, 1.28);

      float micro = microFilament(p);
      float fineTex = 0.58 + 0.72 * micro;

      // 3D click shockwave light shell
      float waveGlow = 0.0;
      if (u_waveStrength > 0.004) {
        float wd = length(p - u_waveOrigin) - u_waveRadius;
        float shell = exp(-(wd * wd) / 0.0028) * u_waveStrength;
        waveGlow = shell * (0.45 + 1.45 * dust + 1.05 * rim + 0.65 * gas);
      }

      // Subtle localized hover luminescence around active ✦ project star
      float hoverGlow = 0.0;
      if (u_hoverStrength > 0.004) {
        float hd2 = dot(p - u_hoverPos, p - u_hoverPos);
        hoverGlow = exp(-hd2 / 0.016) * u_hoverStrength * (0.24 + 0.85 * dust + 0.65 * gas);
      }

      // Fast 1-tap directional UV & grazing silhouette rim enhancement ONLY where dust is present
      float liveRimBoost = 0.0;
      float ionEdgeCyan = 0.0;
      if (dust > 0.025) {
        vec3 upUvw = clamp(uvw + UV_STAR_DIR * 0.020, 0.002, 0.998);
        float dustUp = pow(texture(u_volume, upUvw).r, 1.39);
        // High only on thin upper/rear outer silhouette skin facing OB stars (zero inside solid caps!)
        float exposedTop = clamp((dust - dustUp * 1.12) * 3.0, 0.0, 1.0);
        float thinSkin = smoothstep(0.025, 0.14, dust) * (1.0 - smoothstep(0.24, 0.56, dust));
        float grazing = smoothstep(0.18, 0.95, T);
        liveRimBoost = exposedTop * thinSkin * grazing * (0.55 + 0.75 * micro);
        // Whisper-thin electric cyan-white photo-evaporative ionization mist on the very outermost rim edge
        ionEdgeCyan = exposedTop * smoothstep(0.025, 0.09, dust) * (1.0 - smoothstep(0.12, 0.28, dust)) * grazing;
      }

      // Strong physical dust extinction so dark molecular trunks & heads sharply silhouette against cyan gas
      float sigmaDust = dust * (16.5 * (0.84 + 0.30 * micro));
      float sigmaGas  = gas * 0.34;
      float sigmaT    = sigmaDust + sigmaGas;
      float stepT     = exp(-sigmaT * dt);

      // 1. Rich deep translucent Hubble O III sapphire-teal-cyan specimen cavity gas
      vec3 gasEmit = o3GasColor(clamp(gas * 1.18, 0.0, 1.0)) * (gas * 2.15 * (0.78 + 0.36 * micro));

      // 2. Dark craggy espresso-mahogany molecular core & glowing burnt-copper ridges (NEVER flat beige!)
      vec3 coreTint = vec3(0.044, 0.016, 0.007); // #0B0402 deep obsidian-espresso core
      vec3 ridgeTint = mix(
        vec3(0.32, 0.115, 0.036),                // #521D09 dark carved mahogany-rust
        vec3(0.88, 0.380, 0.105),                // #E0611B glowing ember-copper ridge
        smoothstep(0.14, 0.74, warm * fineTex)
      );
      vec3 dustEmit = coreTint * (dust * 0.90) + ridgeTint * (warm * 4.45 * fineTex);

      // 3. Razor-thin backlit photo-evaporative ember-gold -> ivory-white silhouette rim + whisper cyan lip
      float rimTotal = clamp(rim * (0.58 + 0.85 * micro) + liveRimBoost * 0.92, 0.0, 1.35) * breath;
      vec3 rimEmit = ionizedRimColor(clamp(rimTotal * 0.94, 0.0, 1.0)) * (rimTotal * 11.40)
        + vec3(0.54, 0.90, 1.00) * (ionEdgeCyan * 0.72);

      // 4. Interactive shockwave & hover volumetric accents
      vec3 pulseEmit = mix(vec3(0.42, 0.86, 1.0), vec3(1.0, 0.78, 0.38), clamp(dust * 1.4 + rim, 0.0, 1.0))
        * (waveGlow * 1.95 + hoverGlow * 0.55);

      float absorbWeight = sigmaT > 0.001 ? (1.0 - stepT) / sigmaT : dt;
      accumRgb += T * (gasEmit + dustEmit + pulseEmit) * absorbWeight;
      accumRgb += T * rimEmit * min(dt, absorbWeight * 1.50);
      T *= stepT;
    }

    t += dt;
  }

  // Rich astrophysical HDR tone-mapping preserving deep sapphire blues, dark mahogany cores & crisp ivory rims
  vec3 mapped = 1.0 - exp(-accumRgb * 1.32);
  mapped = mix(mapped, mapped * mapped * (3.0 - 2.0 * mapped), 0.18);
  mapped = clamp(mapped, 0.0, 1.0);

  // Seamless alpha blending onto obsidian #06070A with zero rectangular canvas seam
  float luma = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
  float opacity = clamp(max(1.0 - T, smoothstep(0.003, 0.042, luma)), 0.0, 1.0);

  fragColor = vec4(mapped * opacity, opacity);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || 'Shader compile error';
    gl.deleteShader(sh);
    throw new Error(log);
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'Program link error';
    gl.deleteProgram(prog);
    throw new Error(log);
  }
  return prog;
}

async function loadAtlasSource(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch volume atlas (${res.status}): ${url}`);
  const blob = await res.blob();
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob, {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
    } catch {
      try {
        return await createImageBitmap(blob);
      } catch {
        // Fallback to HTMLImageElement below
      }
    }
  }
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objUrl);
      reject(err);
    };
    img.src = objUrl;
  });
}

function unpackAtlasToTexture3D(gl, source) {
  const atlasW = TILES_X * VOL_N;
  const halfH = TILES_Y * VOL_N;
  const atlasH = halfH * 2;

  const tempTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tempTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);

  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tempTex, 0);

  const rawAtlas = new Uint8Array(atlasW * atlasH * 4);
  gl.readPixels(0, 0, atlasW, atlasH, gl.RGBA, gl.UNSIGNED_BYTE, rawAtlas);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fbo);
  gl.deleteTexture(tempTex);

  if (typeof source.close === 'function') {
    source.close();
  }

  const volBytes = new Uint8Array(VOL_N * VOL_N * VOL_N * 4);
  const occGrid = new Uint8Array(OCC_N * OCC_N * OCC_N);
  const rowBytes = VOL_N * 4;
  const atlasStride = atlasW * 4;
  const halfByteOffset = halfH * atlasStride;
  const sliceBytes = VOL_N * VOL_N * 4;
  const occStep = VOL_N / OCC_N;

  for (let k = 0; k < VOL_N; k += 1) {
    const tx = k % TILES_X;
    const ty = Math.floor(k / TILES_X);
    const baseDst = k * sliceBytes;
    const baseSrcX = tx * VOL_N * 4;
    const baseSrcY = ty * VOL_N;

    for (let j = 0; j < VOL_N; j += 1) {
      const srcTop = (baseSrcY + j) * atlasStride + baseSrcX;
      const srcBot = srcTop + halfByteOffset;
      const dstOff = baseDst + j * rowBytes;
      for (let i = 0; i < VOL_N; i += 1) {
        const s4 = i * 4;
        volBytes[dstOff + s4] = rawAtlas[srcTop + s4];
        volBytes[dstOff + s4 + 1] = rawAtlas[srcTop + s4 + 1];
        volBytes[dstOff + s4 + 2] = rawAtlas[srcTop + s4 + 2];
        volBytes[dstOff + s4 + 3] = rawAtlas[srcBot + s4];
      }
    }

    if (k % occStep === 1) {
      const oz = Math.floor(k / occStep);
      for (let oy = 0; oy < OCC_N; oy += 1) {
        const j = oy * occStep + 1;
        const srcRow = (baseSrcY + j) * atlasStride + baseSrcX;
        for (let ox = 0; ox < OCC_N; ox += 1) {
          const i = ox * occStep + 1;
          occGrid[(oz * OCC_N + oy) * OCC_N + ox] = rawAtlas[srcRow + i * 4];
        }
      }
    }
  }

  const tex3d = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, tex3d);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.RGBA8,
    VOL_N,
    VOL_N,
    VOL_N,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    volBytes,
  );

  return { tex3d, occGrid };
}

/* ============================================================================
   2D RETINA OVERLAY RENDERER — CUBE FRAME, TICKS, AXIS LABELS, STARS & 14 ✦
   ============================================================================ */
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

function drawFourPointStarPath(ctx, cx, cy, outerR, waistRatio = 0.16) {
  const w = outerR * waistRatio;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  ctx.quadraticCurveTo(cx + w, cy - w, cx + outerR, cy);
  ctx.quadraticCurveTo(cx + w, cy + w, cx, cy + outerR);
  ctx.quadraticCurveTo(cx - w, cy + w, cx - outerR, cy);
  ctx.quadraticCurveTo(cx - w, cy - w, cx, cy - outerR);
  ctx.closePath();
}

function drawHubbleDiffractionSpikes(ctx, px, py, len, alpha, rgb, lineWidth = 0.72) {
  const [r, g, b] = rgb;
  ctx.save();
  ctx.lineWidth = lineWidth;

  const gradH = ctx.createLinearGradient(px - len, py, px + len, py);
  gradH.addColorStop(0, `rgba(${r},${g},${b},0)`);
  gradH.addColorStop(0.32, `rgba(${r},${g},${b},${(alpha * 0.36).toFixed(3)})`);
  gradH.addColorStop(0.5, `rgba(255,255,255,${alpha.toFixed(3)})`);
  gradH.addColorStop(0.68, `rgba(${r},${g},${b},${(alpha * 0.36).toFixed(3)})`);
  gradH.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.strokeStyle = gradH;
  ctx.beginPath();
  ctx.moveTo(px - len, py);
  ctx.lineTo(px + len, py);
  ctx.stroke();

  const gradV = ctx.createLinearGradient(px, py - len, px, py + len);
  gradV.addColorStop(0, `rgba(${r},${g},${b},0)`);
  gradV.addColorStop(0.32, `rgba(${r},${g},${b},${(alpha * 0.36).toFixed(3)})`);
  gradV.addColorStop(0.5, `rgba(255,255,255,${alpha.toFixed(3)})`);
  gradV.addColorStop(0.68, `rgba(${r},${g},${b},${(alpha * 0.36).toFixed(3)})`);
  gradV.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.strokeStyle = gradV;
  ctx.beginPath();
  ctx.moveTo(px, py - len);
  ctx.lineTo(px, py + len);
  ctx.stroke();
  ctx.restore();
}

function drawCssFallbackNebula(ctx, size, hullVerts) {
  if (!hullVerts.length) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(hullVerts[0].px, hullVerts[0].py);
  for (let i = 1; i < hullVerts.length; i += 1) {
    ctx.lineTo(hullVerts[i].px, hullVerts[i].py);
  }
  ctx.closePath();
  ctx.clip();

  const cx = size * 0.55;
  const cy = size * 0.42;
  const gasGrad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.44);
  gasGrad.addColorStop(0, 'rgba(77, 181, 220, 0.52)');
  gasGrad.addColorStop(0.45, 'rgba(26, 109, 150, 0.32)');
  gasGrad.addColorStop(1, 'rgba(6, 7, 10, 0)');
  ctx.fillStyle = gasGrad;
  ctx.fillRect(0, 0, size, size);

  const rimGrad = ctx.createRadialGradient(size * 0.48, size * 0.45, size * 0.02, size * 0.48, size * 0.45, size * 0.26);
  rimGrad.addColorStop(0, 'rgba(247, 185, 104, 0.55)');
  rimGrad.addColorStop(0.45, 'rgba(110, 52, 24, 0.45)');
  rimGrad.addColorStop(1, 'rgba(13, 7, 5, 0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

function renderOverlayFrame(ctx, size, cam, opts) {
  const {
    occGrid,
    bgStars,
    landmarks,
    hoveredId,
    focusedId,
    autoHighlightedId,
    pulseTime,
    reducedMotion,
    waveState,
    webglFallback,
  } = opts;

  ctx.clearRect(0, 0, size, size);

  const scale = clamp(size / 440, 0.68, 1.15);
  const centerX = size * 0.5;
  const centerY = size * 0.5;

  // 1. Project cube vertices & compute exact front-facing faces for convex-hull silhouette edges
  const projVerts = CUBE_VERTS.map((v) => projectPoint3D(v, size, cam));
  const faceFront = CUBE_FACE_NORMALS.map(
    (n) => n[0] * cam.camPos[0] + n[1] * cam.camPos[1] + n[2] * cam.camPos[2] > 0.5,
  );

  const silhouetteEdges = [];
  const hullVertIndices = new Set();
  for (let i = 0; i < CUBE_EDGES.length; i += 1) {
    const e = CUBE_EDGES[i];
    if (faceFront[e.f1] !== faceFront[e.f2]) {
      silhouetteEdges.push(e);
      hullVertIndices.add(e.a);
      hullVertIndices.add(e.b);
    }
  }

  const hullVerts = Array.from(hullVertIndices)
    .map((vi) => projVerts[vi])
    .sort((a, b) => Math.atan2(a.py - centerY, a.px - centerX) - Math.atan2(b.py - centerY, b.px - centerX));

  if (webglFallback) {
    drawCssFallbackNebula(ctx, size, hullVerts);
  }

  // 2. Crisp dust-occluded 3D cosmic background stars clipped strictly inside cube hull
  if (hullVerts.length >= 3) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hullVerts[0].px, hullVerts[0].py);
    for (let i = 1; i < hullVerts.length; i += 1) {
      ctx.lineTo(hullVerts[i].px, hullVerts[i].py);
    }
    ctx.closePath();
    ctx.clip();

    for (let i = 0; i < bgStars.length; i += 1) {
      const st = bgStars[i];
      const p = projectPoint3D([st.x, st.y, st.z], size, cam);
      const trans = sampleDustTransmittance(occGrid, cam.camPos, [st.x, st.y, st.z]);
      const vis = st.alpha * (0.12 + 0.88 * trans);
      if (vis < 0.04) continue;

      const twinkle = reducedMotion ? 1.0 : 0.88 + 0.12 * Math.sin(pulseTime * 1.9 + st.phase);
      const alpha = clamp(vis * twinkle, 0, 0.96);
      const r = st.radius * scale;
      const [cr, cg, cb] = st.rgb;

      if (st.hasMiniSpike && trans > 0.45) {
        drawHubbleDiffractionSpikes(ctx, p.px, p.py, (3.8 + r * 2.2) * scale, alpha * 0.65, st.rgb, 0.6);
      }

      ctx.beginPath();
      ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Technical 1px outer silhouette cube frame, bright corners, outward ticks & X/Y/Z 1/2 labels
  const renderedLabels = [];
  ctx.save();
  ctx.lineCap = 'butt';
  const labelFontSize = Math.round(clamp(9.6 * scale, 8.5, 10.5) * 2) / 2;
  ctx.font = `400 ${labelFontSize}px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';

  for (let i = 0; i < silhouetteEdges.length; i += 1) {
    const e = silhouetteEdges[i];
    const pA = projVerts[e.a];
    const pB = projVerts[e.b];
    const dx = pB.px - pA.px;
    const dy = pB.py - pA.py;
    const edgeLen = Math.hypot(dx, dy);
    if (edgeLen < 2) continue;

    const tx = dx / edgeLen;
    const ty = dy / edgeLen;
    let nx = -ty;
    let ny = tx;
    const midX = (pA.px + pB.px) * 0.5;
    const midY = (pA.py + pB.py) * 0.5;
    if (nx * (midX - centerX) + ny * (midY - centerY) < 0) {
      nx = -nx;
      ny = -ny;
    }

    // Crisp 1px outer silhouette edge
    ctx.beginPath();
    ctx.moveTo(pA.px, pA.py);
    ctx.lineTo(pB.px, pB.py);
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(232, 241, 255, 0.58)';
    ctx.stroke();

    // Reinforced bright white corner vertices
    const capLen = Math.min(edgeLen * 0.14, 9.5 * scale);
    ctx.beginPath();
    ctx.moveTo(pA.px, pA.py);
    ctx.lineTo(pA.px + tx * capLen, pA.py + ty * capLen);
    ctx.moveTo(pB.px, pB.py);
    ctx.lineTo(pB.px - tx * capLen, pB.py - ty * capLen);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(248, 251, 255, 0.90)';
    ctx.stroke();

    const edgeVis = smoothstep(30 * scale, 72 * scale, edgeLen);
    if (edgeVis > 0.04) {
      const divs = 8;
      for (let d = 1; d < divs; d += 1) {
        const frac = d / divs;
        const bx = pA.px + dx * frac;
        const by = pA.py + dy * frac;
        const isMid = d === 4;
        const isQuarter = d === 2 || d === 6;
        const tickLen = (isMid ? 5.6 : isQuarter ? 3.1 : 2.0) * scale;
        const tickAlpha = (isMid ? 0.78 : isQuarter ? 0.50 : 0.34) * edgeVis;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + nx * tickLen, by + ny * tickLen);
        ctx.lineWidth = isMid ? 1.0 : 0.85;
        ctx.strokeStyle = `rgba(232, 241, 255, ${tickAlpha.toFixed(3)})`;
        ctx.stroke();
      }

      // Cleanly offset JetBrains Mono axis label with side-aware alignment so '-' never touches tick
      const isHorizontalNormal = Math.abs(nx) > 0.65;
      let lx;
      let ly;
      if (isHorizontalNormal) {
        const sidePad = 9.5 * scale;
        ctx.textAlign = nx > 0 ? 'left' : 'right';
        lx = clamp(midX + nx * sidePad, nx > 0 ? 10 : 38, nx > 0 ? size - 38 : size - 10);
        ly = clamp(midY + ny * sidePad, 10, size - 10);
      } else {
        ctx.textAlign = 'center';
        const offset = 15.5 * scale;
        lx = clamp(midX + nx * offset, 26, size - 26);
        ly = clamp(midY + ny * offset, 10, size - 10);
      }

      ctx.fillStyle = `rgba(226, 236, 252, ${(0.78 * edgeVis).toFixed(3)})`;
      ctx.fillText(e.label, lx, ly);
      renderedLabels.push({ label: e.label, x: Number(lx.toFixed(1)), y: Number(ly.toFixed(1)) });
    }
  }
  ctx.restore();

  // 4. All 14 Embedded 3D Clickable ✦ (star4) Project Landmarks — delicate Hubble diffraction stars
  const activeId = hoveredId || focusedId || autoHighlightedId || null;
  const projectedLandmarks = [];
  let activeItem = null;
  let activePillRect = null;

  for (let i = 0; i < landmarks.length; i += 1) {
    const lm = landmarks[i];
    const p = projectPoint3D([lm.x, lm.y, lm.z], size, cam);
    const trans = sampleDustTransmittance(occGrid, cam.camPos, [lm.x, lm.y, lm.z]);
    const depthVis = clamp(0.46 + 0.54 * trans, 0.46, 1.0);
    const item = { landmark: lm, px: p.px, py: p.py, cz: p.cz, trans, depthVis };
    projectedLandmarks.push(item);
    if (activeId && lm.id === activeId) {
      activeItem = item;
    }
  }

  projectedLandmarks.sort((a, b) => b.cz - a.cz);

  for (let i = 0; i < projectedLandmarks.length; i += 1) {
    const { landmark, px, py, depthVis } = projectedLandmarks[i];
    if (activeItem && landmark.id === activeItem.landmark.id) continue;

    const twinkle = reducedMotion ? 0 : Math.sin(pulseTime * 2.1 + landmark.idx * 1.13);
    let waveFlare = 0;
    if (waveState && waveState.strength > 0.01) {
      const wd =
        Math.hypot(
          landmark.x - waveState.origin[0],
          landmark.y - waveState.origin[1],
          landmark.z - waveState.origin[2],
        ) - waveState.radius;
      waveFlare = Math.exp(-(wd * wd) / 0.008) * waveState.strength;
    }

    // Pin-sharp astronomical Hubble diffraction stars:
    // - 3 prominent open-nebula Hubble stars (slarp, fluted-glass, design-canvas): crisp white-ice + spikes
    // - 15 secondary landmarks: jewel-sharp pinpoints with delicate hairline cross spikes (zero yellow polka dots!)
    const baseSpike =
      (landmark.prominent ? 16.0 : 5.3) * scale * (0.80 + 0.20 * depthVis) + waveFlare * 7.5 * scale;
    const starOuter =
      (landmark.prominent ? 3.5 : 2.15) * scale * (0.86 + 0.14 * depthVis) +
      twinkle * 0.18 * scale +
      waveFlare * 2.2 * scale;
    const starInner = starOuter * 0.56;

    const glowR = (landmark.prominent ? 9.2 : 3.5) * scale + waveFlare * 5.2 * scale;
    const glowGrad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
    if (landmark.prominent) {
      glowGrad.addColorStop(0, `rgba(242, 250, 255, ${(0.52 * depthVis + waveFlare * 0.30).toFixed(3)})`);
      glowGrad.addColorStop(0.40, `rgba(165, 224, 252, ${(0.16 * depthVis + waveFlare * 0.14).toFixed(3)})`);
      glowGrad.addColorStop(1, 'rgba(110, 190, 240, 0)');
    } else {
      glowGrad.addColorStop(0, `rgba(255, 250, 240, ${(0.28 * depthVis + waveFlare * 0.30).toFixed(3)})`);
      glowGrad.addColorStop(0.48, `rgba(220, 236, 255, ${(0.09 * depthVis + waveFlare * 0.14).toFixed(3)})`);
      glowGrad.addColorStop(1, 'rgba(200, 224, 255, 0)');
    }
    ctx.beginPath();
    ctx.arc(px, py, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();

    // Hairline Hubble + horizontal & vertical cross diffraction spikes
    drawHubbleDiffractionSpikes(
      ctx,
      px,
      py,
      baseSpike,
      clamp((landmark.prominent ? 0.88 : 0.68) * depthVis + waveFlare * 0.22, 0.24, 0.98),
      landmark.prominent ? [216, 242, 255] : [244, 240, 228],
      landmark.prominent ? 0.72 : 0.52,
    );

    // Slim concave 4-point star (✦) core in crisp starlight white / whisper champagne
    drawFourPointStarPath(ctx, px, py, starOuter, 0.14);
    ctx.fillStyle = landmark.prominent
      ? `rgba(242, 250, 255, ${clamp(0.96 * depthVis + waveFlare * 0.12, 0.46, 1).toFixed(3)})`
      : `rgba(255, 248, 232, ${clamp(0.88 * depthVis + waveFlare * 0.14, 0.42, 1).toFixed(3)})`;
    ctx.fill();

    // Pure incandescent #FFFFFF pinpoint center
    drawFourPointStarPath(ctx, px, py, starInner, 0.18);
    ctx.fillStyle = `rgba(255, 255, 255, ${clamp(0.98 * depthVis + waveFlare * 0.12, 0.50, 1).toFixed(3)})`;
    ctx.fill();
  }

  // 5. Hovered / Keyboard-Focused ✦ Project Landmark Flare + Reticle + Borderless JetBrains Mono Callout
  if (activeItem) {
    const { landmark, px, py } = activeItem;
    ctx.save();

    const haloR = 19 * scale;
    const haloGrad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
    haloGrad.addColorStop(0, 'rgba(255, 226, 138, 0.78)');
    haloGrad.addColorStop(0.45, 'rgba(255, 154, 48, 0.32)');
    haloGrad.addColorStop(1, 'rgba(255, 120, 24, 0)');
    ctx.beginPath();
    ctx.arc(px, py, haloR, 0, Math.PI * 2);
    ctx.fillStyle = haloGrad;
    ctx.fill();

    drawHubbleDiffractionSpikes(ctx, px, py, 21 * scale, 0.96, [255, 224, 128], 0.85);

    const retR = 10.8 * scale;
    ctx.beginPath();
    ctx.moveTo(px, py - retR);
    ctx.lineTo(px + retR, py);
    ctx.lineTo(px, py + retR);
    ctx.lineTo(px - retR, py);
    ctx.closePath();
    ctx.lineWidth = 1.1 * scale;
    ctx.strokeStyle = 'rgba(255, 184, 51, 0.92)';
    ctx.stroke();

    drawFourPointStarPath(ctx, px, py, 9.2 * scale, 0.17);
    ctx.fillStyle = '#FFD43B';
    ctx.fill();
    drawFourPointStarPath(ctx, px, py, 5.1 * scale, 0.20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const compactPill = size < 390;
    const fontSize = Math.round((compactPill ? 10.5 : 11.5) * clamp(scale, 0.86, 1.06) * 2) / 2;
    const idxText = `${landmark.index} · `;
    const nameText = landmark.label;
    const arrowText = ' ↘';

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `400 ${fontSize}px ${MONO_FONT}`;
    const wIdx = ctx.measureText(idxText).width;
    const wArrow = ctx.measureText(arrowText).width;
    ctx.font = `500 ${fontSize}px ${MONO_FONT}`;
    const wName = ctx.measureText(nameText).width;

    const padX = compactPill ? 7 : 9;
    const pillH = Math.round(fontSize + (compactPill ? 9 : 10));
    const pillW = Math.ceil(wIdx + wName + wArrow + padX * 2);
    const leaderGap = (compactPill ? 12 : 15) * scale;
    const edgeMargin = compactPill ? 44 : 10;

    const rightRoom = size - edgeMargin - (px + leaderGap + pillW);
    const leftRoom = px - leaderGap - pillW - edgeMargin;
    const placeLeft = rightRoom < 0 && leftRoom >= rightRoom;
    const pillX = clamp(
      placeLeft ? px - leaderGap - pillW : px + leaderGap,
      compactPill ? 14 : 8,
      Math.max(8, size - pillW - (compactPill ? 14 : 8)),
    );
    const pillY = clamp(py - pillH * 0.5, 10, Math.max(10, size - pillH - 10));
    const textMidY = pillY + pillH * 0.5 + 0.5;

    const tickStartX = placeLeft ? px - retR : px + retR;
    const tickEndX = placeLeft ? pillX + pillW : pillX;
    ctx.beginPath();
    ctx.moveTo(tickStartX, py);
    ctx.lineTo(tickEndX, pillY + pillH * 0.5);
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(255, 184, 51, 0.72)';
    ctx.stroke();

    drawRoundedRectPath(ctx, pillX - 2, pillY - 2, pillW + 4, pillH + 4, 5);
    ctx.fillStyle = 'rgba(6, 7, 10, 0.68)';
    ctx.fill();
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 3);
    ctx.fillStyle = 'rgba(6, 7, 10, 0.94)';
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

    activePillRect = {
      x: pillX,
      y: pillY,
      w: pillW,
      h: pillH,
      id: landmark.id,
    };

    ctx.restore();
  }

  return {
    silhouetteEdgeCount: silhouetteEdges.length,
    renderedLabels,
    projectedLandmarks,
    activePillRect,
  };
}

/* ============================================================================
   MOUNT CONTROLLER — HERO VOLUMETRIC PILLARS OF CREATION CUBE
   ============================================================================ */
export function mountPillarsNebula(webglCanvas, overlayCanvas, options = {}) {
  if (!overlayCanvas) return null;
  const ctx2d = overlayCanvas.getContext('2d', { alpha: true });
  if (!ctx2d) return null;

  const projects = Array.isArray(options.projects) ? options.projects : [];
  const coordEl = options.coordEl || null;
  const statusEl = options.statusEl || null;
  const atlasUrl = options.atlasUrl || 'assets/img/pillars-volume.png';
  const onSelectProject = typeof options.onSelectProject === 'function' ? options.onSelectProject : null;
  const staticMode = Boolean(options.staticMode);

  const landmarks = buildNebulaLandmarks(projects);
  const bgStars = buildBackgroundStars(275);

  const initialYaw = typeof options.yaw === 'number' ? options.yaw : REST_YAW;
  const initialTilt = typeof options.tilt === 'number' ? options.tilt : REST_TILT;
  const initialHoveredId = options.hoveredId || null;

  const state = {
    yaw: initialYaw,
    tilt: initialTilt,
    velYaw: 0,
    velTilt: 0,
    parallaxYaw: 0,
    parallaxTilt: 0,
    targetParallaxYaw: 0,
    targetParallaxTilt: 0,
    autoOrbitScale: 1,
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
    reducedMotion: staticMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    pointerInside: false,
    pointerLocalX: null,
    pointerLocalY: null,
    hoveredLandmark: initialHoveredId ? landmarks.find((l) => l.id === initialHoveredId) || null : null,
    autoHighlightedLandmark: null,
    activePillRect: null,
    tapCandidateLandmark: null,
    focusedIndex: -1,
    coordVisible: false,
    coordAuto: false,
    coordText: '',
    lastRenderedCoordText: '',
    coordHideTimer: 0,
    wave: null,
    lastHandledTapAt: 0,
    lastPointerDownAt: 0,
  };

  const isMobileAutoMode = () =>
    !staticMode &&
    (window.innerWidth <= 768 ||
      window.matchMedia('(hover: none) and (pointer: coarse)').matches);

  let gl = null;
  let prog = null;
  let vao = null;
  let vbo = null;
  let tex3d = null;
  let occGrid = null;
  let uniforms = null;
  let webglReady = false;
  let volumeLoaded = false;

  if (webglCanvas) {
    try {
      gl = webglCanvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: 'default',
        preserveDrawingBuffer: staticMode,
      });
      if (gl) {
        prog = createProgram(gl, VERT_SRC, FRAG_SRC);
        vao = gl.createVertexArray();
        vbo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW,
        );
        const posLoc = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);

        uniforms = {
          volume: gl.getUniformLocation(prog, 'u_volume'),
          camPos: gl.getUniformLocation(prog, 'u_camPos'),
          camFwd: gl.getUniformLocation(prog, 'u_camFwd'),
          camRight: gl.getUniformLocation(prog, 'u_camRight'),
          camUp: gl.getUniformLocation(prog, 'u_camUp'),
          tanHalfFov: gl.getUniformLocation(prog, 'u_tanHalfFov'),
          time: gl.getUniformLocation(prog, 'u_time'),
          steps: gl.getUniformLocation(prog, 'u_steps'),
          hoverPos: gl.getUniformLocation(prog, 'u_hoverPos'),
          hoverStrength: gl.getUniformLocation(prog, 'u_hoverStrength'),
          waveOrigin: gl.getUniformLocation(prog, 'u_waveOrigin'),
          waveRadius: gl.getUniformLocation(prog, 'u_waveRadius'),
          waveStrength: gl.getUniformLocation(prog, 'u_waveStrength'),
        };
        webglReady = true;
      }
    } catch (err) {
      console.warn('[pillars-nebula] WebGL2 init fell back to 2D:', err);
      gl = null;
      webglReady = false;
    }
  }

  const telemetry = {
    ready: true,
    webglReady,
    volumeLoaded: false,
    texture3DActive: false,
    activeContexts: webglReady ? 1 : 0,
    paused: state.reducedMotion,
    yaw: state.yaw,
    tilt: state.tilt,
    steps: 64,
    beaconCount: landmarks.length,
    landmarkShape: 'star4',
    silhouetteEdgeCount: 0,
    axisLabels: [],
    visibleLandmarks: [],
    hoveredProjectId: state.hoveredLandmark ? state.hoveredLandmark.id : null,
    hoveredProjectLabel: state.hoveredLandmark
      ? `${state.hoveredLandmark.index} · ${state.hoveredLandmark.label}`
      : null,
    autoHighlightedProjectId: null,
    mobileAutoMode: false,
    activePillClientRect: null,
    coordText: '',
    coordAlpha: 0,
    beaconClickCount: 0,
    lastSelectedProjectId: null,
    totalShockwaves: 0,
  };
  if (!staticMode) {
    window.__pillarsNebulaState = telemetry;
  }

  let cssSize = 440;
  let overlayDpr = 1;
  let glDpr = 1;
  let rafId = 0;
  let lastNow = performance.now();
  let destroyed = false;

  function showCoordDom(text, isAuto = false) {
    if (!text) return;
    if (state.coordHideTimer) {
      window.clearTimeout(state.coordHideTimer);
      state.coordHideTimer = 0;
    }
    state.coordText = text;
    state.coordVisible = true;
    state.coordAuto = isAuto;
    telemetry.coordText = text;
    telemetry.coordAlpha = isAuto ? 0.78 : 1;
    if (coordEl) {
      if (state.lastRenderedCoordText !== text) {
        coordEl.innerHTML = `${text}<span class="hero-pillars-coord-plus" aria-hidden="true">+</span>`;
        state.lastRenderedCoordText = text;
      }
      coordEl.classList.add('is-visible');
      coordEl.classList.toggle('is-auto', isAuto);
    }
  }

  function scheduleHideCoordDom(immediate = false) {
    if (state.coordHideTimer) {
      window.clearTimeout(state.coordHideTimer);
      state.coordHideTimer = 0;
    }
    const hideNow = () => {
      state.coordVisible = false;
      state.coordAuto = false;
      telemetry.coordAlpha = 0;
      telemetry.coordText = '';
      if (coordEl) {
        coordEl.classList.remove('is-visible');
        coordEl.classList.remove('is-auto');
      }
    };
    if (immediate) {
      hideNow();
    } else {
      state.coordHideTimer = window.setTimeout(() => {
        state.coordHideTimer = 0;
        if (
          !state.pointerInside &&
          !state.dragging &&
          state.focusedIndex < 0 &&
          !state.autoHighlightedLandmark
        ) {
          hideNow();
        }
      }, 900);
    }
  }

  function resize() {
    const rect = overlayCanvas.getBoundingClientRect();
    const nextSize = Math.max(
      140,
      Math.round(Math.min(rect.width || 440, rect.height || rect.width || 440)),
    );
    const devDpr = window.devicePixelRatio || 1;
    const isMobile = window.innerWidth <= 560;
    const nextOverlayDpr = Math.min(devDpr, 2);
    const maxGlDpr = staticMode ? 2 : isMobile ? 1.15 : 1.45;
    const nextGlDpr = Math.min(devDpr, maxGlDpr);

    if (
      nextSize === cssSize &&
      nextOverlayDpr === overlayDpr &&
      nextGlDpr === glDpr &&
      overlayCanvas.width === Math.round(nextSize * nextOverlayDpr)
    ) {
      return;
    }

    cssSize = nextSize;
    overlayDpr = nextOverlayDpr;
    glDpr = nextGlDpr;

    overlayCanvas.width = Math.round(cssSize * overlayDpr);
    overlayCanvas.height = Math.round(cssSize * overlayDpr);

    if (webglCanvas) {
      webglCanvas.width = Math.round(cssSize * glDpr);
      webglCanvas.height = Math.round(cssSize * glDpr);
    }
  }

  function getActiveCamera() {
    const effYaw = state.yaw + state.parallaxYaw;
    const effTilt = clamp(state.tilt + state.parallaxTilt, -1.42, 1.42);
    return getCameraBasis(effYaw, effTilt);
  }

  function getActiveWaveParams() {
    if (!state.wave) return { origin: [0, 0, 0], radius: 0, strength: 0 };
    const p = clamp(state.wave.age / state.wave.duration, 0, 1);
    const radius = p * 0.92;
    const strength = Math.pow(1 - p, 1.15) * smoothstep(0, 0.06, p + 0.02);
    return { origin: state.wave.origin, radius, strength };
  }

  function pickMobileAutoLandmark(cam) {
    if (!landmarks.length) return null;
    const cx = cssSize * 0.5;
    const cy = cssSize * 0.5;
    const currentId = state.autoHighlightedLandmark ? state.autoHighlightedLandmark.id : null;
    const hysteresisPx = 12 * clamp(cssSize / 440, 0.72, 1.05);

    const candidates = [];
    for (let i = 0; i < landmarks.length; i += 1) {
      const lm = landmarks[i];
      const p = projectPoint3D([lm.x, lm.y, lm.z], cssSize, cam);
      const trans = sampleDustTransmittance(occGrid, cam.camPos, [lm.x, lm.y, lm.z]);
      const radialDist = Math.hypot(p.px - cx, (p.py - cy) * 0.44);
      const depthPenalty = (p.cz - (CAM_DIST - 0.55)) * cssSize * 0.20;
      const fullRadial = Math.hypot(p.px - cx, p.py - cy);
      const edgeFrac = fullRadial / Math.max(1, cssSize * 0.36);
      const edgePenalty = edgeFrac > 0.78 ? (edgeFrac - 0.78) * cssSize * 0.48 : 0;
      const dustPenalty = (1 - trans) * cssSize * 0.06;
      let score = radialDist + depthPenalty + edgePenalty + dustPenalty;
      if (currentId && lm.id === currentId) {
        score -= hysteresisPx;
      }
      candidates.push({
        lm,
        score,
        isFront: p.cz <= CAM_DIST + 0.08,
      });
    }

    const front = candidates.filter((c) => c.isFront);
    const pool = front.length ? front : candidates;
    pool.sort((a, b) => a.score - b.score);
    return pool[0] ? pool[0].lm : null;
  }

  function syncMobileAutoHighlight(cam) {
    const mobileMode = isMobileAutoMode();
    telemetry.mobileAutoMode = mobileMode;

    if (!mobileMode || state.dragging || state.hoveredLandmark || state.focusedIndex >= 0) {
      if (state.autoHighlightedLandmark) {
        state.autoHighlightedLandmark = null;
        telemetry.autoHighlightedProjectId = null;
        if (!state.hoveredLandmark && state.focusedIndex < 0) {
          telemetry.hoveredProjectId = null;
          telemetry.hoveredProjectLabel = null;
          if (!state.pointerInside && !state.dragging && state.coordAuto) {
            scheduleHideCoordDom(true);
          }
        }
      }
      return;
    }

    const nextAuto = pickMobileAutoLandmark(cam);
    state.autoHighlightedLandmark = nextAuto;
    telemetry.autoHighlightedProjectId = nextAuto ? nextAuto.id : null;
    telemetry.hoveredProjectId = nextAuto ? nextAuto.id : null;
    telemetry.hoveredProjectLabel = nextAuto ? `${nextAuto.index} · ${nextAuto.label}` : null;

    if (nextAuto) {
      showCoordDom(
        formatSpatialCoord(nextAuto.x, nextAuto.y, nextAuto.z, `${nextAuto.index} ${nextAuto.label}`),
        true,
      );
    }
  }

  function render() {
    if (destroyed) return;
    resize();

    const cam = getActiveCamera();
    syncMobileAutoHighlight(cam);

    const activeLm =
      state.hoveredLandmark ||
      (state.focusedIndex >= 0 ? landmarks[state.focusedIndex] : null) ||
      state.autoHighlightedLandmark;
    const waveState = getActiveWaveParams();

    if (gl && webglReady && volumeLoaded && tex3d) {
      const isMobile = window.innerWidth <= 560;
      const steps = staticMode ? 72 : isMobile ? 48 : 64;
      telemetry.steps = steps;

      gl.viewport(0, 0, webglCanvas.width, webglCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, tex3d);
      gl.uniform1i(uniforms.volume, 0);

      gl.uniform3fv(uniforms.camPos, cam.camPos);
      gl.uniform3fv(uniforms.camFwd, cam.fwd);
      gl.uniform3fv(uniforms.camRight, cam.right);
      gl.uniform3fv(uniforms.camUp, cam.up);
      gl.uniform1f(uniforms.tanHalfFov, TAN_HALF_FOV);
      gl.uniform1f(uniforms.time, state.pulseTime);
      gl.uniform1i(uniforms.steps, steps);

      if (activeLm) {
        gl.uniform3f(uniforms.hoverPos, activeLm.x, activeLm.y, activeLm.z);
        gl.uniform1f(uniforms.hoverStrength, 1.0);
      } else {
        gl.uniform3f(uniforms.hoverPos, 0, 0, 0);
        gl.uniform1f(uniforms.hoverStrength, 0.0);
      }

      gl.uniform3fv(uniforms.waveOrigin, waveState.origin);
      gl.uniform1f(uniforms.waveRadius, waveState.radius);
      gl.uniform1f(uniforms.waveStrength, waveState.strength);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
    }

    ctx2d.setTransform(overlayDpr, 0, 0, overlayDpr, 0, 0);
    const overlayResult = renderOverlayFrame(ctx2d, cssSize, cam, {
      occGrid,
      bgStars,
      landmarks,
      hoveredId: state.hoveredLandmark ? state.hoveredLandmark.id : null,
      focusedId: state.focusedIndex >= 0 ? landmarks[state.focusedIndex]?.id : null,
      autoHighlightedId: state.autoHighlightedLandmark ? state.autoHighlightedLandmark.id : null,
      pulseTime: state.pulseTime,
      reducedMotion: state.reducedMotion,
      waveState,
      webglFallback: !(gl && webglReady && volumeLoaded),
    });

    const rect = overlayCanvas.getBoundingClientRect();
    const scaleX = rect.width ? rect.width / cssSize : 1;
    const scaleY = rect.height ? rect.height / cssSize : 1;

    state.activePillRect = overlayResult.activePillRect;
    telemetry.activePillClientRect = overlayResult.activePillRect
      ? {
          id: overlayResult.activePillRect.id,
          left: Number((rect.left + overlayResult.activePillRect.x * scaleX).toFixed(1)),
          top: Number((rect.top + overlayResult.activePillRect.y * scaleY).toFixed(1)),
          width: Number((overlayResult.activePillRect.w * scaleX).toFixed(1)),
          height: Number((overlayResult.activePillRect.h * scaleY).toFixed(1)),
          cx: Number(
            (rect.left + (overlayResult.activePillRect.x + overlayResult.activePillRect.w * 0.5) * scaleX).toFixed(1),
          ),
          cy: Number(
            (rect.top + (overlayResult.activePillRect.y + overlayResult.activePillRect.h * 0.5) * scaleY).toFixed(1),
          ),
        }
      : null;

    telemetry.yaw = Number(state.yaw.toFixed(4));
    telemetry.tilt = Number(state.tilt.toFixed(4));
    telemetry.silhouetteEdgeCount = overlayResult.silhouetteEdgeCount;
    telemetry.axisLabels = overlayResult.renderedLabels.map((l) => l.label);
    telemetry.visibleLandmarks = overlayResult.projectedLandmarks.map((item) => ({
      id: item.landmark.id,
      index: item.landmark.index,
      label: item.landmark.label,
      x: Number(item.px.toFixed(1)),
      y: Number(item.py.toFixed(1)),
      clientX: Number((rect.left + item.px * scaleX).toFixed(1)),
      clientY: Number((rect.top + item.py * scaleY).toFixed(1)),
      cz: Number(item.cz.toFixed(3)),
      depthVis: Number(item.depthVis.toFixed(3)),
      world: [item.landmark.x, item.landmark.y, item.landmark.z],
    }));
  }

  function clientToLocal(clientX, clientY) {
    const rect = overlayCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      lx: ((clientX - rect.left) / rect.width) * cssSize,
      ly: ((clientY - rect.top) / rect.height) * cssSize,
      rect,
    };
  }

  function findNearestLandmarkLocal(lx, ly, maxDistPx = 28) {
    if (lx === null || ly === null || !landmarks.length) return null;
    const cam = getActiveCamera();
    let best = null;
    let bestScore = maxDistPx;
    for (let i = 0; i < landmarks.length; i += 1) {
      const lm = landmarks[i];
      const p = projectPoint3D([lm.x, lm.y, lm.z], cssSize, cam);
      const dist = Math.hypot(p.px - lx, p.py - ly);
      const limit = state.hoveredLandmark && state.hoveredLandmark.id === lm.id ? maxDistPx + 4 : maxDistPx;
      const score = dist + (p.cz - CAM_DIST) * 3.0;
      if (dist <= limit && score < bestScore) {
        bestScore = score;
        best = lm;
      }
    }
    return best;
  }

  function clientToCubeWorldHit(clientX, clientY) {
    const local = clientToLocal(clientX, clientY);
    if (!local) return null;
    const ndcX = (local.lx / cssSize) * 2 - 1;
    const ndcY = 1 - (local.ly / cssSize) * 2;
    const cam = getActiveCamera();
    const rx = cam.fwd[0] + (ndcX * cam.right[0] + ndcY * cam.up[0]) * TAN_HALF_FOV;
    const ry = cam.fwd[1] + (ndcX * cam.right[1] + ndcY * cam.up[1]) * TAN_HALF_FOV;
    const rz = cam.fwd[2] + (ndcX * cam.right[2] + ndcY * cam.up[2]) * TAN_HALF_FOV;
    const len = Math.hypot(rx, ry, rz) || 1;
    const rd = [rx / len, ry / len, rz / len];
    const hit = intersectRayBoxJS(cam.camPos, rd);
    if (!hit) return null;
    const tMid = (hit[0] + hit[1]) * 0.5;
    return [
      clamp(cam.camPos[0] + rd[0] * tMid, -0.48, 0.48),
      clamp(cam.camPos[1] + rd[1] * tMid, -0.48, 0.48),
      clamp(cam.camPos[2] + rd[2] * tMid, -0.48, 0.48),
    ];
  }

  function setHoveredLandmark(lm) {
    const prevId = state.hoveredLandmark ? state.hoveredLandmark.id : null;
    const nextId = lm ? lm.id : null;
    state.hoveredLandmark = lm;
    telemetry.hoveredProjectId = nextId;
    telemetry.hoveredProjectLabel = lm ? `${lm.index} · ${lm.label}` : null;
    overlayCanvas.classList.toggle('is-beacon-hover', Boolean(lm));
    if (prevId !== nextId) {
      render();
    }
  }

  function shouldAnimate() {
    if (staticMode || destroyed) return false;
    if (!state.inViewport || !state.pageVisible) return false;
    if (state.dragging || state.wave !== null) return true;
    if (Math.abs(state.velYaw) > 0.0004 || Math.abs(state.velTilt) > 0.0004) return true;
    if (
      Math.abs(state.targetParallaxYaw - state.parallaxYaw) > 0.0004 ||
      Math.abs(state.targetParallaxTilt - state.parallaxTilt) > 0.0004
    ) {
      return !state.reducedMotion;
    }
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

    const holdOrbit = Boolean(state.hoveredLandmark || state.focusedIndex >= 0);
    const targetAuto = holdOrbit ? 0 : 1;
    const easeRate = targetAuto < state.autoOrbitScale ? 15 : 3.6;
    state.autoOrbitScale += (targetAuto - state.autoOrbitScale) * (1 - Math.exp(-dt * easeRate));
    if (targetAuto === 0 && state.autoOrbitScale < 0.002) state.autoOrbitScale = 0;

    const parLerp = 1 - Math.exp(-dt * 6.5);
    state.parallaxYaw += (state.targetParallaxYaw - state.parallaxYaw) * parLerp;
    state.parallaxTilt += (state.targetParallaxTilt - state.parallaxTilt) * parLerp;

    if (!state.dragging) {
      state.yaw += state.velYaw * dt;
      state.tilt = clamp(state.tilt + state.velTilt * dt, -1.42, 1.42);
      const damping = holdOrbit ? Math.exp(-dt * 14) : Math.pow(0.915, dt * 60);
      state.velYaw *= damping;
      state.velTilt *= damping;
      if (Math.abs(state.velYaw) < 0.0004) state.velYaw = 0;
      if (Math.abs(state.velTilt) < 0.0004) state.velTilt = 0;

      if (!state.reducedMotion && state.autoOrbitScale > 0.001) {
        state.yaw += 0.125 * state.autoOrbitScale * dt;
        const gentleTiltTarget = REST_TILT + Math.sin(state.pulseTime * 0.22) * 0.055;
        if (Math.abs(state.velTilt) < 0.01 && Math.abs(state.tilt - gentleTiltTarget) < 0.18) {
          state.tilt += (gentleTiltTarget - state.tilt) * Math.min(1, dt * 0.4 * state.autoOrbitScale);
        }
      }
    }

    if (
      !state.dragging &&
      !isMobileAutoMode() &&
      state.pointerLocalX !== null &&
      state.pointerLocalY !== null
    ) {
      const nearest = findNearestLandmarkLocal(state.pointerLocalX, state.pointerLocalY, 28);
      if ((nearest ? nearest.id : null) !== (state.hoveredLandmark ? state.hoveredLandmark.id : null)) {
        state.hoveredLandmark = nearest;
        telemetry.hoveredProjectId = nearest ? nearest.id : null;
        telemetry.hoveredProjectLabel = nearest ? `${nearest.index} · ${nearest.label}` : null;
        overlayCanvas.classList.toggle('is-beacon-hover', Boolean(nearest));
        if (nearest) {
          showCoordDom(formatSpatialCoord(nearest.x, nearest.y, nearest.z, `${nearest.index} ${nearest.label}`));
        }
      }
    }

    if (state.wave) {
      state.wave.age += dt;
      if (state.wave.age >= state.wave.duration) {
        state.wave = null;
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

  function updatePointerHover(clientX, clientY) {
    const local = clientToLocal(clientX, clientY);
    if (!local) {
      state.pointerInside = false;
      state.pointerLocalX = null;
      state.pointerLocalY = null;
      state.targetParallaxYaw = 0;
      state.targetParallaxTilt = 0;
      setHoveredLandmark(null);
      return;
    }

    state.pointerLocalX = local.lx;
    state.pointerLocalY = local.ly;

    if (!state.reducedMotion && !state.dragging) {
      const nx = (local.lx / cssSize) * 2 - 1;
      const ny = (local.ly / cssSize) * 2 - 1;
      state.targetParallaxYaw = clamp(nx, -1, 1) * 0.045;
      state.targetParallaxTilt = clamp(-ny, -1, 1) * 0.035;
    }

    const hitLm = state.dragging ? null : findNearestLandmarkLocal(local.lx, local.ly, 28);
    setHoveredLandmark(hitLm);

    if (hitLm) {
      state.pointerInside = true;
      showCoordDom(formatSpatialCoord(hitLm.x, hitLm.y, hitLm.z, `${hitLm.index} ${hitLm.label}`));
      return;
    }

    const cubeHit = clientToCubeWorldHit(clientX, clientY);
    if (!cubeHit) {
      if (state.pointerInside) {
        state.pointerInside = false;
        scheduleHideCoordDom(false);
      }
      return;
    }

    state.pointerInside = true;
    showCoordDom(formatSpatialCoord(cubeHit[0], cubeHit[1], cubeHit[2]));
  }

  function triggerShockwaveAt(clientX, clientY) {
    const hit = clientToCubeWorldHit(clientX, clientY) || [0, 0.08, 0];
    telemetry.totalShockwaves += 1;
    showCoordDom(formatSpatialCoord(hit[0], hit[1], hit[2]));
    if (!state.reducedMotion) {
      state.wave = { origin: hit, age: 0.012, duration: 1.25 };
      render();
      ensureLoop();
    }
  }

  function selectLandmark(lm) {
    if (!lm) return;
    telemetry.beaconClickCount += 1;
    telemetry.lastSelectedProjectId = lm.id;
    showCoordDom(formatSpatialCoord(lm.x, lm.y, lm.z, `${lm.index} ${lm.label}`));
    if (onSelectProject) {
      onSelectProject(lm.project);
    }
  }

  function hitTestActivePillLocal(lx, ly, pad = 10) {
    const pr = state.activePillRect;
    if (!pr || lx === null || ly === null) return null;
    if (
      lx >= pr.x - pad &&
      lx <= pr.x + pr.w + pad &&
      ly >= pr.y - pad &&
      ly <= pr.y + pr.h + pad
    ) {
      return landmarks.find((l) => l.id === pr.id) || null;
    }
    return null;
  }

  function findTapLandmarkLocal(lx, ly) {
    if (lx === null || ly === null) return null;
    // 1. Check floating callout pill with generous 10px touch padding first
    const pillHit = hitTestActivePillLocal(lx, ly, 10);
    if (pillHit) return pillHit;

    // 2. Check proximity (<= 34px) to the currently auto-highlighted mobile star
    if (state.autoHighlightedLandmark) {
      const cam = getActiveCamera();
      const autoLm = state.autoHighlightedLandmark;
      const p = projectPoint3D([autoLm.x, autoLm.y, autoLm.z], cssSize, cam);
      if (Math.hypot(p.px - lx, p.py - ly) <= 34) {
        return autoLm;
      }
    }

    // 3. Fallback to nearest ✦ landmark (wider 34px touch radius on mobile)
    return findNearestLandmarkLocal(lx, ly, isMobileAutoMode() ? 34 : 28);
  }

  function handleCleanTapAt(clientX, clientY) {
    state.lastHandledTapAt = performance.now();
    const local = clientToLocal(clientX, clientY);
    const hitLm =
      state.tapCandidateLandmark ||
      (local ? findTapLandmarkLocal(local.lx, local.ly) : null) ||
      state.hoveredLandmark;
    state.tapCandidateLandmark = null;
    if (hitLm) {
      selectLandmark(hitLm);
      return;
    }
    triggerShockwaveAt(clientX, clientY);
  }

  function onPointerDown(e) {
    state.lastPointerDownAt = performance.now();
    const local = clientToLocal(e.clientX, e.clientY);
    // Capture pill or highlighted star BEFORE entering drag mode (which temporarily hides mobile auto-pill)
    state.tapCandidateLandmark = local ? findTapLandmarkLocal(local.lx, local.ly) : null;

    state.dragging = true;
    state.pointerId = e.pointerId;
    state.downX = e.clientX;
    state.downY = e.clientY;
    state.dragDist = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.velYaw = 0;
    state.velTilt = 0;
    state.focusedIndex = -1;

    if (local) {
      state.pointerLocalX = local.lx;
      state.pointerLocalY = local.ly;
      const preHit =
        !isMobileAutoMode() && e.pointerType === 'mouse'
          ? findNearestLandmarkLocal(local.lx, local.ly, 28)
          : state.tapCandidateLandmark;
      setHoveredLandmark(preHit);
      if (preHit) {
        state.pointerInside = true;
        showCoordDom(formatSpatialCoord(preHit.x, preHit.y, preHit.z, `${preHit.index} ${preHit.label}`));
      } else {
        updatePointerHover(e.clientX, e.clientY);
      }
    }

    overlayCanvas.classList.add('is-grabbing');
    try {
      overlayCanvas.setPointerCapture(e.pointerId);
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

      if (state.dragDist >= 6) {
        state.tapCandidateLandmark = null;
        if (state.hoveredLandmark) {
          setHoveredLandmark(null);
        }
      }

      const sensitivity = 0.0085;
      state.yaw -= dx * sensitivity;
      state.tilt = clamp(state.tilt + dy * sensitivity, -1.42, 1.42);
      state.velYaw = -dx * sensitivity * 15;
      state.velTilt = dy * sensitivity * 15;

      updatePointerHover(e.clientX, e.clientY);
      render();
      return;
    }

    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      if (isMobileAutoMode()) {
        // On narrow viewports with a pointer, let mobile auto-highlight run undisturbed unless dragging/tapping
        return;
      }
      updatePointerHover(e.clientX, e.clientY);
      ensureLoop();
    }
  }

  function endDrag(e) {
    if (!state.dragging || (e && e.pointerId !== state.pointerId)) return;
    const wasCleanTap = e && e.type === 'pointerup' && state.dragDist < 6;
    state.dragging = false;
    state.pointerId = null;
    overlayCanvas.classList.remove('is-grabbing');
    if (wasCleanTap) {
      handleCleanTapAt(e.clientX, e.clientY);
    } else {
      state.tapCandidateLandmark = null;
    }
    if ((e && e.pointerType !== 'mouse') || isMobileAutoMode()) {
      state.pointerInside = false;
      state.pointerLocalX = null;
      state.pointerLocalY = null;
      setHoveredLandmark(null);
      if (!isMobileAutoMode()) {
        scheduleHideCoordDom(false);
      }
    }
    render();
    ensureLoop();
  }

  function onPointerLeave() {
    state.pointerInside = false;
    state.pointerLocalX = null;
    state.pointerLocalY = null;
    state.targetParallaxYaw = 0;
    state.targetParallaxTilt = 0;
    setHoveredLandmark(null);
    if (!isMobileAutoMode()) {
      scheduleHideCoordDom(false);
    }
    ensureLoop();
  }

  function onSyntheticClick(e) {
    if (state.dragDist >= 6) return;
    if (performance.now() - state.lastHandledTapAt < 120) return;
    handleCleanTapAt(e.clientX, e.clientY);
  }

  function announceFocusedLandmark() {
    const lm = state.focusedIndex >= 0 ? landmarks[state.focusedIndex] : null;
    if (lm) {
      telemetry.hoveredProjectId = lm.id;
      telemetry.hoveredProjectLabel = `${lm.index} · ${lm.label}`;
      showCoordDom(formatSpatialCoord(lm.x, lm.y, lm.z, `${lm.index} ${lm.label}`));
      if (statusEl) {
        statusEl.textContent = `${lm.index} ${lm.label}. Press Enter to open project.`;
      }
    } else if (statusEl) {
      statusEl.textContent = '';
    }
    render();
  }

  function onKeyDown(e) {
    if (!landmarks.length) return;
    if (e.key === 'ArrowRight' || e.key === ']') {
      e.preventDefault();
      state.focusedIndex = (state.focusedIndex + 1 + landmarks.length) % landmarks.length;
      announceFocusedLandmark();
    } else if (e.key === 'ArrowLeft' || e.key === '[') {
      e.preventDefault();
      state.focusedIndex = (state.focusedIndex - 1 + landmarks.length) % landmarks.length;
      announceFocusedLandmark();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (state.focusedIndex >= 0) {
        e.preventDefault();
        selectLandmark(landmarks[state.focusedIndex]);
      }
    } else if (e.key === 'Escape') {
      if (state.focusedIndex >= 0) {
        e.preventDefault();
        state.focusedIndex = -1;
        telemetry.hoveredProjectId = null;
        telemetry.hoveredProjectLabel = null;
        scheduleHideCoordDom(true);
        announceFocusedLandmark();
      }
    }
  }

  function onFocus() {
    // Only engage keyboard landmark highlight on genuine keyboard/programmatic focus (never mouse drag/click)
    if (performance.now() - state.lastPointerDownAt < 320) return;
    if (state.focusedIndex < 0 && landmarks.length) {
      state.focusedIndex = 0;
      announceFocusedLandmark();
    }
  }

  function onBlur() {
    if (state.focusedIndex >= 0) {
      state.focusedIndex = -1;
      if (!state.hoveredLandmark) {
        telemetry.hoveredProjectId = null;
        telemetry.hoveredProjectLabel = null;
        scheduleHideCoordDom(false);
      }
      render();
    }
  }

  let ro = null;
  let io = null;
  let mq = null;

  const onVisibility = () => {
    state.pageVisible = !document.hidden;
    ensureLoop();
  };

  const onReducedMotion = (e) => {
    state.reducedMotion = e.matches;
    if (state.reducedMotion) {
      state.velYaw = 0;
      state.velTilt = 0;
      state.parallaxYaw = 0;
      state.parallaxTilt = 0;
      state.targetParallaxYaw = 0;
      state.targetParallaxTilt = 0;
      state.wave = null;
      render();
    }
    ensureLoop();
  };

  if (!staticMode) {
    overlayCanvas.addEventListener('pointerdown', onPointerDown);
    overlayCanvas.addEventListener('pointermove', onPointerMove);
    overlayCanvas.addEventListener('pointerup', endDrag);
    overlayCanvas.addEventListener('pointercancel', endDrag);
    overlayCanvas.addEventListener('pointerleave', onPointerLeave);
    overlayCanvas.addEventListener('click', onSyntheticClick);
    overlayCanvas.addEventListener('keydown', onKeyDown);
    overlayCanvas.addEventListener('focus', onFocus);
    overlayCanvas.addEventListener('blur', onBlur);

    ro = new ResizeObserver(() => render());
    ro.observe(overlayCanvas);

    io = new IntersectionObserver(
      (entries) => {
        state.inViewport = entries.some((entry) => entry.isIntersecting);
        ensureLoop();
      },
      { threshold: 0.02 },
    );
    io.observe(overlayCanvas);

    document.addEventListener('visibilitychange', onVisibility);
    mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', onReducedMotion);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!destroyed) render();
    });
  }

  render();

  const readyPromise = (async () => {
    if (!gl || !webglReady) return false;
    try {
      const source = await loadAtlasSource(atlasUrl);
      if (destroyed) {
        if (typeof source.close === 'function') source.close();
        return false;
      }
      const unpacked = unpackAtlasToTexture3D(gl, source);
      tex3d = unpacked.tex3d;
      occGrid = unpacked.occGrid;
      volumeLoaded = true;
      telemetry.volumeLoaded = true;
      telemetry.texture3DActive = true;
      render();
      ensureLoop();
      return true;
    } catch (err) {
      console.warn('[pillars-nebula] Atlas load failed, keeping 2D fallback:', err);
      webglReady = false;
      telemetry.webglReady = false;
      render();
      return false;
    }
  })();

  ensureLoop();

  return {
    ready: readyPromise,
    render,
    setOrbit(yaw, tilt) {
      state.yaw = yaw;
      state.tilt = clamp(tilt, -1.42, 1.42);
      state.velYaw = 0;
      state.velTilt = 0;
      render();
    },
    destroy() {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (state.coordHideTimer) window.clearTimeout(state.coordHideTimer);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      if (!staticMode) {
        document.removeEventListener('visibilitychange', onVisibility);
        if (mq) mq.removeEventListener('change', onReducedMotion);
        overlayCanvas.removeEventListener('pointerdown', onPointerDown);
        overlayCanvas.removeEventListener('pointermove', onPointerMove);
        overlayCanvas.removeEventListener('pointerup', endDrag);
        overlayCanvas.removeEventListener('pointercancel', endDrag);
        overlayCanvas.removeEventListener('pointerleave', onPointerLeave);
        overlayCanvas.removeEventListener('click', onSyntheticClick);
        overlayCanvas.removeEventListener('keydown', onKeyDown);
        overlayCanvas.removeEventListener('focus', onFocus);
        overlayCanvas.removeEventListener('blur', onBlur);
      }
      if (gl) {
        if (tex3d) gl.deleteTexture(tex3d);
        if (vbo) gl.deleteBuffer(vbo);
        if (vao) gl.deleteVertexArray(vao);
        if (prog) gl.deleteProgram(prog);
      }
      telemetry.activeContexts = 0;
    },
  };
}
