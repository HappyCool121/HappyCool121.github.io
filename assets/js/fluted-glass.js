/**
 * Single-Lease Two-Pass WebGL2 Clear Wide-Fluted Glass & Micro-ASCII Sun Engine (v6)
 * Adapted from HappyCool121/Fluted-Glass-Shader-Showcase GLSL shaders
 * with zero runtime dependencies.
 *
 * v6 Solar Refined Edition:
 *  - Wide curved clear-optical fluted-glass horizon limb (~18–22 medium-wide ribs
 *    on 1440px desktop, scaling proportionally to ~8–10 on 390px mobile) with zero
 *    orange glass wash: empty dark flanks stay near-transparent #06070A smoked glass
 *    with only whisper-faint neutral specular ridges and a hairline lower meniscus.
 *  - Restrained, centered upside-down micro-ASCII Sun sculpture inspired by Ziyan Lin
 *    Panel A: high-density JetBrains Mono grid (~406x38 on 1440px, ~3.55px CSS cells,
 *    ~6.9px CSS font size rendered via a crisp 2.25x DPR sprite atlas) mapped from a
 *    smooth low-frequency coherent contour field + damped shallow-water pointer PDE.
 *  - Deep ember-to-gold contrast-shaped ramp (pow(I, 1.35)): dim umber/rust fringes
 *    (. · : | 1 i l t f r) -> burnt-orange/copper mid-body (c..* / k..&) -> amber-gold
 *    dense core ($ # 8 B W M) -> <10% soft warm gold-ivory focal peak highlights.
 *  - Delicate micro-dot wisps (1.5–2.5px pinpoint dots) peeling in coherent curved
 *    streams off active crests and pointer/click disturbances, strictly clipped inside
 *    the curved optical glass meniscus.
 *  - Strict single-lease WebGL2 context (<= 1 active WebGL2 context globally).
 *  - Pauses requestAnimationFrame when offscreen, document.hidden, or reduced-motion.
 */

export const FLUTED_PRESETS = Object.freeze({
  solar_sun: {
    id: 'solar_sun',
    name: 'Solar Sun v6',
    patternIndex: 0,
    glassPattern: 's_curve',
    phaseOffset: 0.18,
    fluteWidthPx: 72,
    curvature: 0.16,
    angleDeg: 4.2,
    refraction: 1.42,
    fallbackGradient:
      'radial-gradient(ellipse 46% 58% at 50% 0%, rgba(217, 91, 20, 0.28) 0%, rgba(110, 35, 11, 0.14) 44%, rgba(6, 7, 10, 0) 78%)',
  },
});

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Shared wide-horizon curved glass meniscus reach measured downward from top edge [0..1].
 * At center (nx = 0.5): ~0.778 down the fluted band.
 * At edges  (nx = 0/1): ~0.248 down the fluted band.
 * Center/edge ratio = 3.13x — smooth Slarp-style curved lower glass edge leaving
 * generous obsidian #06070A negative space above "I like to build".
 */
export function solarLimbReach(nx) {
  const dx = (nx - 0.5) * 2.0;
  return clamp(Math.sqrt(Math.max(0.01, 1.46 - dx * dx)) - 0.43, 0.22, 0.84);
}

/**
 * Medium-wide vertical flute division count across viewport width:
 *  - 1440px desktop -> 20 ribs (~72px/rib, strictly in [18, 22])
 *  - 1024px tablet  -> 15 ribs (~68px/rib, in [13, 16])
 *  - 390px mobile   -> 9 ribs  (~43px/rib, strictly in [7, 12])
 *  - 320px mobile   -> 8 ribs  (~40px/rib)
 */
export function computeFluteCount(cssW) {
  const safeW = Math.max(240, cssW);
  const ribWidthPx =
    safeW >= 1100
      ? 72
      : 42 + ((clamp(safeW, 320, 1100) - 320) / 780) * 30;
  return clamp(Math.round(safeW / ribWidthPx), 7, 22);
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 vUv;
void main() {
  vUv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// PASS 1: Localized soft internal light-scatter field derived strictly from the ASCII texture.
// Outputs pure vec4(0.0) wherever there are no glyphs (keeping outer glass flanks 100% clear/dark).
const PASS1_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D u_asciiWaterTex;
uniform vec2 u_texelStep;

void main() {
  vec4 acc = vec4(0.0);
  // Compact 9-tap weighted kernel for subtle localized ember radiance behind dense core glyphs only
  vec2 s = u_texelStep;
  acc += texture(u_asciiWaterTex, clamp(vUv, 0.001, 0.999)) * 0.26;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(s.x, 0.0), 0.001, 0.999)) * 0.12;
  acc += texture(u_asciiWaterTex, clamp(vUv - vec2(s.x, 0.0), 0.001, 0.999)) * 0.12;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(0.0, s.y), 0.001, 0.999)) * 0.11;
  acc += texture(u_asciiWaterTex, clamp(vUv - vec2(0.0, s.y), 0.001, 0.999)) * 0.11;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(s.x, s.y) * 1.4, 0.001, 0.999)) * 0.07;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(-s.x, s.y) * 1.4, 0.001, 0.999)) * 0.07;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(s.x, -s.y) * 1.4, 0.001, 0.999)) * 0.07;
  acc += texture(u_asciiWaterTex, clamp(vUv + vec2(-s.x, -s.y) * 1.4, 0.001, 0.999)) * 0.07;
  fragColor = acc;
}
`;

// PASS 2: Clear medium-wide optical S-curve fluted glass refracting the centered
// micro-ASCII Sun & fine micro-dot wisps with zero orange glass wash
const PASS2_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D u_scatterTex;
uniform sampler2D u_asciiWaterTex;
uniform float u_aspect;
uniform float u_angle;
uniform float u_freq;
uniform float u_curvature;
uniform float u_phaseOffset;
uniform float u_refraction;
uniform vec2 u_pointer;
uniform float u_pointerEnergy;
uniform vec2 u_pointerVel;
uniform float u_pulse;
uniform vec2 u_pulseOrigin;

const vec3 SPACE_BG = vec3(6.0 / 255.0, 7.0 / 255.0, 10.0 / 255.0);

float interleavedGradientNoise(vec2 fragCoord) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(fragCoord, magic.xy)));
}

float solarLimbReach(float uvx) {
  float dx = (uvx - 0.5) * 2.0;
  return clamp(sqrt(max(0.01, 1.46 - dx * dx)) - 0.43, 0.22, 0.84);
}

// Crisp single-tap sampler for high-res micro-ASCII & micro-dot wisp texture
vec4 sampleAscii(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(u_asciiWaterTex, uv);
}

vec4 sampleScatter(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(u_scatterTex, uv);
}

void main() {
  float topDepth = 1.0 - vUv.y;
  float limbReach = solarLimbReach(vUv.x);
  float dLimb = topDepth - limbReach;

  // Crisp anti-aliased curved optical glass meniscus mask (1 inside glass, 0 in #06070A space)
  float sunGlassMask = 1.0 - smoothstep(-0.014, 0.014, dLimb);
  float bottomSafety = smoothstep(0.0, 0.024, vUv.y);

  vec2 p = (vUv - 0.5) * vec2(u_aspect, 1.0);
  float ct = cos(u_angle);
  float st = sin(u_angle);
  vec2 baseU = vec2(ct, st);
  vec2 baseV = vec2(-st, ct);

  float u = dot(p, baseU);
  float v = dot(p, baseV);

  // Subtle tactile pointer warp & expanding click wave along the wide optical ribs
  float ptrDx = vUv.x - u_pointer.x;
  float ptrDy = (vUv.y - u_pointer.y) * 0.65;
  float ptrLocal = exp(-(ptrDx * ptrDx / 0.022 + ptrDy * ptrDy / 0.36)) * u_pointerEnergy;
  float ptrWide = exp(-(ptrDx * ptrDx / 0.064)) * u_pointerEnergy;

  float pulseActive = step(0.001, u_pulse) * step(u_pulse, 0.999);
  float pulseAmp = pulseActive * pow(max(0.0, 1.0 - u_pulse), 1.6);
  float pulseDist = abs(vUv.x - u_pulseOrigin.x);
  float pulseFront = u_pulse * 0.95;
  float pulseEnv = exp(-pow((pulseDist - pulseFront) / 0.072, 2.0)) * pulseAmp;
  float pulseWave = sin((pulseDist - pulseFront) * 28.0) * pulseEnv;

  // Gentle organic S-curve medium-wide optical flutes (~18-22 ribs on 1440px desktop)
  float sFreq = 2.05;
  float sAmp = max(0.014, u_curvature * 0.85);
  float waveOffset = sAmp * sin(v * sFreq + 0.35);
  float slope = sAmp * sFreq * cos(v * sFreq + 0.35);
  float pointerPhaseWarp = ptrLocal * (0.20 * clamp(u_pointerVel.x * 0.45, -1.0, 1.0) - ptrDx * 1.45);
  float phase = (u + waveOffset) * u_freq + u_phaseOffset + pointerPhaseWarp + pulseWave * 0.22;
  vec2 axisU = normalize(baseU + slope * baseV);
  vec2 axisV = vec2(-axisU.y, axisU.x);

  float fluteId = floor(phase);
  float t = fract(phase);
  float fw = max(fwidth(phase), 0.0016);

  // Clean wide cylindrical plano-convex optical rib profile
  float leftSeam = smoothstep(0.0, max(0.024, fw * 1.7), t);
  float rightEdge = smoothstep(1.0, 1.0 - max(0.018, fw * 1.4), t);
  float seam = leftSeam * rightEdge;
  float edgeShadow = smoothstep(0.0, 0.075, t) * smoothstep(1.0, 0.925, t);

  float s = pow(clamp(t, 0.0001, 1.0), 0.88);
  float nx = mix(-0.76, 0.80, s);
  float bevelL = 1.0 - smoothstep(0.0, 0.13, t);
  float bevelR = smoothstep(0.87, 1.0, t);
  nx = mix(nx, -0.94, bevelL * 0.44);
  nx = mix(nx, 0.94, bevelR * 0.40);
  float nxFlute = clamp(nx, -0.96, 0.96);
  float nyFlute = 0.032 * sin(v * 1.95 + fluteId * 0.85);
  float nzFlute = sqrt(max(0.06, 1.0 - min(0.94, nxFlute * nxFlute * 0.82 + nyFlute * nyFlute)));

  vec2 nScreenXY = nxFlute * axisU + nyFlute * axisV;
  vec3 N = normalize(vec3(nxFlute, nyFlute, nzFlute));
  vec3 Nscreen = normalize(vec3(nScreenXY, nzFlute));

  // Snell's law refraction: tack-sharp primary tap + whisper-warm bevel dispersion (zero green/cyan fringe!)
  float localRefraction = u_refraction * (1.0 + ptrLocal * 0.24 + pulseEnv * 0.32);
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float edgeDispMask = clamp(bevelL * 0.90 + bevelR * 0.82, 0.0, 1.0);
  float dispSpread = 0.010 * min(localRefraction, 2.0) + (ptrLocal * 0.007 + pulseEnv * 0.010);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.18, 1.50 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);

  float asciiBevelAmp = 1.0 + 0.58 * (bevelL + bevelR);
  float asciiThickness = 0.100 * localRefraction * asciiBevelAmp * sunGlassMask;
  vec2 aspectScale = vec2(1.0 / max(u_aspect, 0.25), 1.0);
  vec2 asciiDispCenter = refrG.xy * asciiThickness * aspectScale;
  vec2 asciiDispWarm = (refrR.xy - refrG.xy) * (0.75 + 0.45 * edgeDispMask) * asciiThickness * aspectScale;

  // 1. Single-tap locked-RGB refracted micro-ASCII & pinpoint micro-dot wisps (zero green/cyan split)
  vec4 aC = sampleAscii(vUv + asciiDispCenter);
  // Subtle warm red-amber refractive edge whisper strictly along glass rib bevels (never leaves G > R)
  vec4 aWarm = sampleAscii(vUv + asciiDispCenter + asciiDispWarm);
  float warmEdgeLift = max(0.0, aWarm.a * aWarm.r - aC.a * aC.r) * (0.24 * edgeDispMask);

  // Enforce clean warm ember-to-gold monotonicity (R >= G >= B)
  vec3 asciiRgb = vec3(
    aC.r,
    min(aC.g, aC.r),
    min(aC.b, min(aC.g, aC.r))
  );
  float asciiCov = aC.a;

  // 2. Subtle localized internal optical scatter strictly from glowing glyphs behind this rib
  // (Zero on empty dark flanks where u_scatterTex == 0!)
  vec4 scatter = sampleScatter(vUv + asciiDispCenter * 1.15);
  float scatterEnergy = clamp(scatter.a * dot(scatter.rgb, vec3(0.42, 0.45, 0.13)), 0.0, 1.0);

  // 3. Clear uncolored dark-smoked optical glass base (#06070A interior, micro seam groove)
  vec3 glassCrevice = vec3(3.0 / 255.0, 4.0 / 255.0, 6.0 / 255.0);
  vec3 clearGlass = mix(glassCrevice, SPACE_BG, mix(0.42, 1.0, seam) * mix(0.78, 1.0, edgeShadow));

  // Whisper-subtle ember optical transmission strictly behind dense glowing ASCII cells
  clearGlass += scatter.rgb * (scatter.a * 0.11 * (0.65 + 0.35 * seam));

  // Composite tack-sharp refracted micro-ASCII & fine micro-dot wisps directly through the clear glass
  vec3 glassWithAscii = mix(clearGlass, asciiRgb, asciiCov);
  // Add whisper-authentic warm red-amber refractive prism fringe strictly on curved rib bevels
  glassWithAscii += vec3(0.95, 0.38, 0.04) * warmEdgeLift;

  // Subtle internal glass bevel ember catch strictly proportional to nearby active ASCII radiance
  float ribEmberCatch = clamp(scatterEnergy * edgeDispMask * seam, 0.0, 1.0);
  glassWithAscii += vec3(0.78, 0.34, 0.08) * (ribEmberCatch * 0.075);

  // 4. Whisper-faint neutral/warm-ivory clear optical glass specular ridge (<= 3.5-4.8% lift)
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.46, 0.38, 0.80));
  vec3 H = normalize(L + V);
  vec3 Lp = normalize(vec3(clamp(-ptrDx * 3.6, -0.92, 0.92), clamp(-ptrDy * 1.5, -0.5, 0.5), 0.78));
  vec3 Hp = normalize(Lp + V);

  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float NdotHp = clamp(dot(N, Hp), 0.0, 1.0);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - NdotV, 3.6) * seam;

  float glassRidge = exp(-pow((t - 0.072) / 0.020, 2.0)) * seam;
  float glassSecondary = exp(-pow((t - 0.915) / 0.024, 2.0)) * seam;
  float glassShoulder = smoothstep(0.03, 0.13, t) * smoothstep(0.32, 0.12, t) * seam;
  float pointerSpec = (pow(NdotHp, 26.0) * 0.028 + pow(NdotHp, 68.0) * 0.044) * ptrWide * seam;
  float rippleSpec = pow(NdotH, 24.0) * 0.048 * pulseEnv * seam;

  // Neutral smoked-glass specular on empty flanks; softly warmed only where ember glyphs glow behind the rib
  vec3 neutralRidgeTint = vec3(0.84, 0.86, 0.91);
  vec3 warmRidgeTint = vec3(0.96, 0.80, 0.54);
  vec3 ridgeTint = mix(neutralRidgeTint, warmRidgeTint, clamp(scatterEnergy * 0.78, 0.0, 0.78));

  float restingLift = glassRidge * 0.046 + glassSecondary * 0.016 + glassShoulder * 0.011 + fresnel * 0.009;
  float specLift = clamp((restingLift + pointerSpec + rippleSpec) * mix(1.0, 0.36, asciiCov), 0.0, 0.12);
  vec3 litGlass = glassWithAscii + ridgeTint * specLift;

  // Slight natural optical darkening right in the narrow crease between ribs
  litGlass = mix(litGlass * 0.72, litGlass, mix(0.45, 1.0, seam));

  // 5. Strict clipping inside curved glass meniscus + razor-delicate hairline lower meniscus edge
  vec3 finalCol = mix(SPACE_BG, litGlass, sunGlassMask);

  float meniscusHairline = exp(-pow((dLimb + 0.001) / 0.0055, 2.0)) * bottomSafety;
  float centerWeight = exp(-pow((vUv.x - 0.5) / 0.25, 2.0));
  vec3 meniscusTint = mix(vec3(0.76, 0.79, 0.86), vec3(0.90, 0.64, 0.34), centerWeight * 0.36);
  float meniscusAlpha = (0.115 + 0.042 * centerWeight) * (0.72 + 0.28 * seam);
  finalCol = mix(finalCol, meniscusTint, meniscusHairline * meniscusAlpha);

  // Guarantee exact #06070A obsidian edge on the lowest 1.6% so zero rectangular seam can appear
  finalCol = mix(SPACE_BG, finalCol, smoothstep(0.0, 0.016, vUv.y));

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.1 / 255.0);
  fragColor = vec4(clamp(finalCol + dither, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error: ${log}`);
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
    const log = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link error: ${log}`);
  }
  return prog;
}

/**
 * Coherent Micro-ASCII Inverted Sun & Fine Micro-Dot Wisp Simulation (v6)
 *
 * - Literally tiny JetBrains Mono characters (~406x38 on 1440px, ~3.55px CSS cell width,
 *   ~6.9px CSS font size) baked into a high-resolution 2.25x DPR sprite atlas.
 * - Centered upside-down sculptural dome fading cleanly into dark #06070A negative space
 *   across the outer left/right flanks (|x - 0.5| > 0.35 on desktop).
 * - Coherent Panel A alphanumeric ramp mapped from contrast-shaped intensity I = pow(raw, 1.35):
 *     Outer fringe   (0.06 - 0.22): . · : | 1 i l t f r   (#3A1307 -> #6E230B, alpha 0.28-0.55)
 *     Lower-mid      (0.22 - 0.45): c v x z u n o a + *   (#9E350D -> #BA4911, alpha 0.60-0.75)
 *     Upper-mid      (0.45 - 0.72): k h d p m w 0 X Z % & (#BA4911 -> #D95B14, alpha 0.75-0.85)
 *     Dense core     (0.72 - 0.88): $ # 8 B W M           (#EA841A -> #FFB340, alpha 0.86-0.95)
 *     Focal peak     (0.88 - 1.00): <10% active glyphs    (#FFE29A -> #FFF4D4, alpha 0.95-0.98)
 * - Fine micro-dot wisps (1.5-2.5px CSS pinpoint dots) peeling in coherent curved streams
 *   off active crests & pointer/click disturbances, strictly clipped inside solarLimbReach(x).
 */
function createMicroAsciiSunSim() {
  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d', { alpha: true });

  const atlasCanvas = document.createElement('canvas');
  const atlasCtx = atlasCanvas.getContext('2d', { alpha: true });

  const dotCanvas = document.createElement('canvas');
  const dotCtx = dotCanvas.getContext('2d', { alpha: true });

  // Exact Panel A coherent 37-glyph alphanumeric density progression
  const RAMP_GLYPHS = [
    '.', '·', ':', '|', '1', 'i', 'l', 't', 'f', 'r',           // 0..9   Outer fringe (0.06 - 0.22)
    'c', 'v', 'x', 'z', 'u', 'n', 'o', 'a', '+', '*',           // 10..19 Lower-mid slope (0.22 - 0.45)
    'k', 'h', 'd', 'p', 'm', 'w', '0', 'X', 'Z', '%', '&',      // 20..30 Upper-mid body (0.45 - 0.72)
    '$', '#', '8', 'B', 'W', 'M',                               // 31..36 Dense core / crest (0.72 - 1.00)
  ];

  // 16 finely-graduated deep ember-to-gold stops with built-in alpha for restrained contrast
  const COLOR_STOPS = [
    'rgba(58, 19, 7, 0.30)',    // 0:  #3A1307 dim deep umber
    'rgba(74, 24, 8, 0.38)',    // 1
    'rgba(92, 30, 10, 0.46)',   // 2
    'rgba(110, 35, 11, 0.54)',  // 3:  #6E230B dark rust
    'rgba(134, 44, 12, 0.61)',  // 4
    'rgba(158, 53, 13, 0.67)',  // 5:  #9E350D rich burnt-orange / dark copper
    'rgba(178, 65, 15, 0.73)',  // 6
    'rgba(198, 78, 17, 0.79)',  // 7
    'rgba(217, 91, 20, 0.85)',  // 8:  #D95B14 burnt-orange
    'rgba(229, 115, 23, 0.87)', // 9
    'rgba(234, 132, 26, 0.90)', // 10: #EA841A warm amber-gold
    'rgba(245, 156, 44, 0.92)', // 11
    'rgba(255, 179, 64, 0.94)', // 12: #FFB340 warm amber-gold peak
    'rgba(255, 206, 112, 0.95)',// 13
    'rgba(255, 226, 154, 0.96)',// 14: #FFE29A soft warm gold-ivory
    'rgba(255, 244, 212, 0.98)',// 15: #FFF4D4 warm ivory focal peak
  ];

  const DOT_COLORS = [
    ['rgba(255, 244, 212, 0.96)', 'rgba(255, 218, 130, 0.38)'], // 0: crisp warm ivory pinpoint
    ['rgba(255, 226, 154, 0.92)', 'rgba(255, 179, 64, 0.32)'],  // 1: soft gold-ivory pinpoint
    ['rgba(255, 179, 64, 0.84)', 'rgba(217, 91, 20, 0.24)'],    // 2: warm amber pinpoint
    ['rgba(217, 91, 20, 0.72)', 'rgba(158, 53, 13, 0.16)'],     // 3: cooling ember pinpoint
  ];

  let cols = 406;
  let rows = 38;
  let pxW = 3240;
  let pxH = 477;
  let cssW = 1440;
  let cssH = 212;
  let asciiDpr = 2.25;
  let cellWidthCss = 3.55;
  let cellHeightCss = 5.58;
  let fontSizeCss = 6.9;
  let atlasCW = 12;
  let atlasCH = 16;
  let atlasFontPx = 0;
  let dotSpriteSize = 14;
  let atlasDirty = true;

  let h = new Float32Array(cols);
  let v = new Float32Array(cols);
  let domeSurf = new Float32Array(cols);

  const wisps = [];
  const MAX_WISPS = 72;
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
   * Horizontal half-span of the centered inverted ASCII Sun dome:
   *  - Desktop (>= 900px): 0.345 -> strong core in |x-0.5| <= 0.18, rust fringes across 0.18..0.34,
   *    pure zero/dark space across outer flanks x < 0.14 and x > 0.86.
   *  - Narrow mobile (390px / 320px): slightly wider relative span (~0.42–0.44) so the centered
   *    dome still breathes gracefully on compact screens.
   */
  function getDomeHalfSpan() {
    if (cssW >= 900) return 0.345;
    const t = (clamp(cssW, 320, 900) - 320) / 580;
    return 0.44 - t * 0.095;
  }

  function mapIntensityToColorIndex(intensity) {
    if (intensity < 0.25) {
      // Outer fringe 0.06..0.25 -> stops 0..3 (#3A1307 -> #6E230B)
      const f = clamp((intensity - 0.06) / 0.19, 0, 1);
      return Math.round(f * 3);
    }
    if (intensity < 0.68) {
      // Mid-body 0.25..0.68 -> stops 4..8 (#9E350D -> #D95B14)
      const f = clamp((intensity - 0.25) / 0.43, 0, 1);
      return 4 + Math.round(f * 4);
    }
    if (intensity < 0.88) {
      // Dense core 0.68..0.88 -> stops 9..12 (#EA841A -> #FFB340)
      const f = clamp((intensity - 0.68) / 0.20, 0, 1);
      return 9 + Math.round(f * 3);
    }
    // Focal peaks 0.88..1.00 -> stops 13..15 (#FFE29A -> #FFF4D4)
    const f = clamp((intensity - 0.88) / 0.12, 0, 1);
    return 13 + Math.round(f * 2);
  }

  function mapIntensityToGlyphIndex(intensity, col, row, u) {
    // Panel-A typographic texture: deterministic per-cell variation within the local density
    // tier coupled to a very slow smooth wave drift (~15s cycle) so adjacent characters read
    // like rich sculpted typography ($8B#MW / khdpmw0XZ%& / cvxzunoa+* / |1iltfr:.) without
    // repetitive runs (MMMMMM) and with zero noisy frame-to-frame static flicker
    const cellSeed = hashRand(((col * 374761393) ^ (row * 668265263)) & 0x7fffffff);
    const slowPhase = 0.5 + 0.5 * Math.sin(cellSeed * 6.2831853 + simClock * 0.38 - u * 2.2);
    const jitter = slowPhase * 2 - 1; // smooth [-1, +1]

    if (intensity < 0.22) {
      // Outer fringe: . · : | 1 i l t f r (indices 0..9)
      const f = clamp((intensity - 0.06) / 0.16, 0, 1);
      const spread = 1.65 * smoothstep(0.08, 0.20, intensity);
      return clamp(Math.round(f * 9 + jitter * spread), 0, 9);
    }
    if (intensity < 0.45) {
      // Lower-mid slope: c v x z u n o a + * (indices 10..19)
      const f = clamp((intensity - 0.22) / 0.23, 0, 1);
      return clamp(Math.round(10 + f * 9 + jitter * 2.6), 10, 19);
    }
    if (intensity < 0.72) {
      // Upper-mid body: k h d p m w 0 X Z % & (indices 20..30)
      const f = clamp((intensity - 0.45) / 0.27, 0, 1);
      return clamp(Math.round(20 + f * 10 + jitter * 3.1), 20, 30);
    }
    // Dense core / crest: $ # 8 B W M (indices 31..36)
    const f = clamp((intensity - 0.72) / 0.28, 0, 1);
    return clamp(Math.round(31 + f * 5 + jitter * 2.35), 31, 36);
  }

  function rebuildAtlas() {
    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const targetFontPx = Math.max(10, fontSizeCss * asciiDpr);
    atlasFontPx = targetFontPx;
    atlasCW = Math.max(10, Math.ceil(cellW * 1.48));
    atlasCH = Math.max(12, Math.ceil(cellH * 1.38));

    atlasCanvas.width = atlasCW * RAMP_GLYPHS.length;
    atlasCanvas.height = atlasCH * COLOR_STOPS.length;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    atlasCtx.font = `500 ${targetFontPx.toFixed(2)}px ${MONO_FONT}`;
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';

    // Keep characters crisply separated on compact mobile cell widths while untouched (1.0) on desktop
    const hScale = cellWidthCss < 3.25 ? clamp(cellWidthCss / 3.25, 0.84, 1.0) : 1.0;

    for (let ci = 0; ci < COLOR_STOPS.length; ci += 1) {
      atlasCtx.fillStyle = COLOR_STOPS[ci];
      const cy = (ci + 0.5) * atlasCH;
      for (let gi = 0; gi < RAMP_GLYPHS.length; gi += 1) {
        const cx = (gi + 0.5) * atlasCW;
        if (hScale < 0.995) {
          atlasCtx.save();
          atlasCtx.translate(cx, cy);
          atlasCtx.scale(hScale, 1);
          atlasCtx.fillText(RAMP_GLYPHS[gi], 0, 0);
          atlasCtx.restore();
        } else {
          atlasCtx.fillText(RAMP_GLYPHS[gi], cx, cy);
        }
      }
    }

    // Bake pinpoint micro-dot sprites (1.5-2.5px CSS diameter -> razor-crisp radial dot at 2.25x DPR)
    dotSpriteSize = Math.max(10, Math.ceil(4.8 * asciiDpr));
    dotCanvas.width = dotSpriteSize * DOT_COLORS.length;
    dotCanvas.height = dotSpriteSize;
    dotCtx.clearRect(0, 0, dotCanvas.width, dotCanvas.height);
    const rCenter = dotSpriteSize * 0.5;
    const coreRad = 1.05 * asciiDpr; // ~2.1px CSS diameter crisp pinpoint dot
    const haloRad = 2.05 * asciiDpr;

    for (let di = 0; di < DOT_COLORS.length; di += 1) {
      const cx = (di + 0.5) * dotSpriteSize;
      const grad = dotCtx.createRadialGradient(cx, rCenter, 0, cx, rCenter, haloRad);
      grad.addColorStop(0.0, DOT_COLORS[di][0]);
      grad.addColorStop(0.48, DOT_COLORS[di][0]);
      grad.addColorStop(0.76, DOT_COLORS[di][1]);
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      dotCtx.fillStyle = grad;
      dotCtx.beginPath();
      dotCtx.arc(cx, rCenter, haloRad, 0, Math.PI * 2);
      dotCtx.fill();

      // Solid crisp inner core so tiny dots survive Snell refraction cleanly
      dotCtx.fillStyle = DOT_COLORS[di][0];
      dotCtx.beginPath();
      dotCtx.arc(cx, rCenter, coreRad * 0.72, 0, Math.PI * 2);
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

      // Smooth centered Panel-A inverted sculptural bell profile tapering cleanly to zero at |u|=1
      const win = smoothstep(1.0, 0.62, absU);
      const bell = (Math.exp(-u * u * 3.15) * 0.49 + Math.pow(Math.max(0, 1 - u * u), 1.75) * 0.085) * win;

      // 3 slow, low-frequency coherent harmonic swells
      const swell =
        (0.036 * Math.sin(u * 3.6 - simClock * 0.68) +
          0.022 * Math.sin(u * 6.8 + simClock * 0.46 + 1.2) +
          0.011 * Math.cos(u * 10.6 - simClock * 0.84)) *
        Math.exp(-u * u * 2.1) *
        win;

      const pdeOffset = h[i] * 0.28 * win;
      // Stay cleanly inside the curved optical glass meniscus with headroom for micro-dot wisps
      const maxReach = Math.max(0, solarLimbReach(nx) - 0.085);
      domeSurf[i] = clamp(bell + swell + pdeOffset, 0, maxReach);
    }

    lastWaveEnergy = Math.sqrt(energySum / cols);
  }

  function resize(nextCssW, nextCssH, nextDisplayDpr, maxTexSize = 4096) {
    const safeW = Math.max(240, nextCssW);
    const safeH = Math.max(120, nextCssH);

    // High-resolution 2.0x-2.5x DPR atlas & ASCII texture so tiny ~6.9px glyphs stay razor-sharp
    const desiredDpr = clamp(Math.max(nextDisplayDpr || 1, 2.25), 2.0, 2.5);
    const maxSafeDpr = Math.min(maxTexSize, 3840) / safeW;
    const nextAsciiDpr = clamp(Math.min(desiredDpr, maxSafeDpr), 1.5, 2.5);

    const nextPxW = Math.max(2, Math.round(safeW * nextAsciiDpr));
    const nextPxH = Math.max(2, Math.round(safeH * nextAsciiDpr));

    // Proportional micro-ASCII grid scale:
    //  - 1440px desktop -> ~406 cols x ~38 rows (~3.55px CSS cell width, ~6.9px CSS font)
    //  - 390px mobile   -> ~136 cols x ~34 rows (~2.87px CSS cell width, ~6.5px CSS font)
    //  - 320px mobile   -> ~116 cols x ~33 rows (~2.76px CSS cell width, ~6.4px CSS font)
    const targetCellW =
      safeW >= 900
        ? 3.55
        : 2.75 + ((clamp(safeW, 320, 900) - 320) / 580) * 0.80;
    const targetCols = clamp(Math.round(safeW / targetCellW), 104, 440);
    const targetCellH = safeH >= 190 ? 5.58 : 5.32;
    const targetRows = clamp(Math.round(safeH / targetCellH), 30, 42);

    cssW = safeW;
    cssH = safeH;
    cellWidthCss = Number((safeW / targetCols).toFixed(2));
    cellHeightCss = Number((safeH / targetRows).toFixed(2));
    fontSizeCss = Number(clamp(cellHeightCss * 1.24, 6.4, 7.2).toFixed(2));

    if (
      nextPxW === pxW &&
      nextPxH === pxH &&
      Math.abs(nextAsciiDpr - asciiDpr) < 0.01 &&
      targetCols === cols &&
      targetRows === rows &&
      offCanvas.width === nextPxW &&
      offCanvas.height === nextPxH
    ) {
      return false;
    }

    pxW = nextPxW;
    pxH = nextPxH;
    asciiDpr = nextAsciiDpr;
    offCanvas.width = pxW;
    offCanvas.height = pxH;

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
    return true;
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

  /**
   * Spawns a coherent curved stream of fine pinpoint micro-dot wisps peeling off
   * an active dome crest/shoulder (inspired by Panel A in linziyan_frame_03 / 05).
   */
  function spawnWispStream(originNx, dirSign, count, boost = 1.0) {
    recomputeDomeSurface();
    const halfSpan = getDomeHalfSpan();
    const minNx = 0.5 - halfSpan * 0.72;
    const maxNx = 0.5 + halfSpan * 0.72;
    const clampedNx = clamp(originNx, minNx, maxNx);
    const colIdx = clamp(Math.round(clampedNx * (cols - 1)), 0, cols - 1);
    const surfY = Math.max(0.14, domeSurf[colIdx]);
    const limbLimit = solarLimbReach(clampedNx) - 0.035;
    if (surfY >= limbLimit - 0.02) return;

    wispSeq += 1;
    const baseDir = dirSign !== 0 ? Math.sign(dirSign) : clampedNx < 0.5 ? -1 : 1;

    for (let k = 0; k < count; k += 1) {
      const frac = count > 1 ? k / (count - 1) : 0;
      const r1 = hashRand(wispSeq * 137 + k * 31);
      const r2 = hashRand(wispSeq * 89 + k * 53);

      // Arrange micro-dots along a graceful coherent curved ribbon peeling off the active shoulder
      const curveArc = Math.sin(frac * Math.PI * 0.85);
      const startX = clampedNx + baseDir * (frac * 0.048 + (r1 - 0.5) * 0.007);
      const localCol = clamp(Math.round(startX * (cols - 1)), 0, cols - 1);
      const localSurf = Math.max(0.10, domeSurf[localCol]);
      const startY = Math.min(
        solarLimbReach(clamp(startX, 0.14, 0.86)) - 0.048,
        localSurf + 0.008 + curveArc * 0.056 + frac * 0.018 + (r2 - 0.5) * 0.010,
      );

      // Smooth tangential breeze velocity peeling outward along a shared curve inside the glass meniscus
      const vx = baseDir * (0.055 + frac * 0.068 + r1 * 0.020) * boost;
      const vy = (0.082 + (1 - frac * 0.55) * 0.068 + r2 * 0.022) * boost;
      const ax = baseDir * 0.024;
      const ay = -(0.20 + frac * 0.10);
      const scale = 0.68 + (1 - frac * 0.36) * 0.42 + (r1 - 0.5) * 0.12; // ~1.5-2.4px CSS pinpoint dots
      const colorIdx = frac < 0.32 ? 0 : frac < 0.66 ? 1 : r2 > 0.45 ? 2 : 3;
      const maxAge = 1.25 + frac * 0.60 + r2 * 0.30;

      pushWisp(startX, startY, vx, vy, ax, ay, scale, colorIdx, maxAge);
    }
  }

  function spawnAmbientStream(preferredNx = null) {
    recomputeDomeSurface();
    wispSeq += 1;
    const halfSpan = getDomeHalfSpan();
    const minNx = 0.5 - halfSpan * 0.62;
    const maxNx = 0.5 + halfSpan * 0.62;
    let nx =
      preferredNx !== null
        ? clamp(preferredNx, minNx, maxNx)
        : minNx + hashRand(wispSeq * 149 + 19) * (maxNx - minNx);

    if (preferredNx === null) {
      // Pick the highest active crest in a local neighborhood so wisps peel organically from peaks
      const centerCol = Math.round(nx * (cols - 1));
      const searchRad = Math.max(6, Math.round(cols * 0.04));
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
    spawnWispStream(nx, dir, 4 + (wispSeq % 3), 0.88);
  }

  function injectPointerWake(nx, vxNorm, vyNorm, energy) {
    if (energy <= 0.01) return;
    const centerCol = clamp(nx, 0, 1) * (cols - 1);
    const speed = Math.min(3.4, Math.hypot(vxNorm, vyNorm));
    const radius = Math.max(6.0, cols * 0.042);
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
    if (Math.abs(nx - 0.5) <= halfSpan * 0.88 && speed > 0.24 && wisps.length < MAX_WISPS) {
      const dir = Math.abs(vxNorm) > 0.12 ? Math.sign(vxNorm) : nx < 0.5 ? -1 : 1;
      spawnWispStream(nx, dir, 3, 0.95 + Math.min(0.45, speed * 0.14));
    }
  }

  function injectClickSplash(nx) {
    recomputeDomeSurface();
    const halfSpan = getDomeHalfSpan();
    // Clamp wave origin gently toward the active dome if clicked near the flanks
    const domeNx = clamp(nx, 0.5 - halfSpan * 0.78, 0.5 + halfSpan * 0.78);
    const centerCol = domeNx * (cols - 1);
    const radius = Math.max(7.0, cols * 0.052);
    const minC = Math.max(0, Math.floor(centerCol - radius * 3.0));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 3.0));

    for (let i = minC; i <= maxC; i += 1) {
      const d = (i - centerCol) / radius;
      const mexicanHat = (1.0 - 1.25 * d * d) * Math.exp(-0.55 * d * d);
      h[i] = clamp(h[i] + mexicanHat * 0.13, -0.24, 0.24);
      v[i] = clamp(v[i] + mexicanHat * 1.25, -2.8, 2.8);
    }
    disturbanceCount += 1;

    // Peel two coherent curved micro-dot wisp arcs fanning left & right inside the clear glass meniscus
    spawnWispStream(domeNx - 0.018, -1, 9, 1.16);
    spawnWispStream(domeNx + 0.018, 1, 9, 1.16);
  }

  function step(dt) {
    const safeDt = clamp(dt, 0.001, 0.05);
    simClock += safeDt;

    // 1. Smooth, low-frequency damped shallow-water PDE along the centered dome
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

    // 2. Gentle periodic coherent micro-dot wisp streams peeling off active dome crests
    if (simClock >= nextAmbientWispAt) {
      if (wisps.length < 22) {
        spawnAmbientStream();
      }
      wispSeq += 1;
      nextAmbientWispAt = simClock + 0.72 + hashRand(wispSeq * 67 + 11) * 0.58;
    }

    // 3. Evolve micro-dot wisps strictly clipped inside the curved optical glass meniscus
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

  function renderToCanvas() {
    if (!offCtx || pxW < 2 || pxH < 2) return;
    if (atlasDirty || atlasFontPx === 0) {
      rebuildAtlas();
    }

    offCtx.clearRect(0, 0, pxW, pxH);

    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const halfACW = atlasCW * 0.5;
    const halfACH = atlasCH * 0.5;
    const denomCols = Math.max(1, cols - 1);
    const halfSpan = getDomeHalfSpan();

    let activeCells = 0;
    let focalPeakCells = 0;

    // 1. Centered upside-down coherent micro-ASCII Sun mound (strictly zero on outer flanks)
    for (let i = 0; i < cols; i += 1) {
      const surfY = domeSurf[i];
      if (surfY <= 0.008) continue;

      const nx = i / denomCols;
      const u = (nx - 0.5) / halfSpan;
      const absU = Math.abs(u);
      if (absU >= 1.0) continue;

      const horizEnv = Math.pow(Math.exp(-u * u * 1.92), 0.86) * smoothstep(1.0, 0.70, absU);
      const pdeEnergy = clamp(Math.abs(h[i]) * 2.1 + Math.abs(v[i]) * 0.12, 0, 0.26);
      const cx = (i + 0.5) * cellW;
      const drawX = Math.round(cx - halfACW);

      for (let r = 0; r < rows; r += 1) {
        const rowY = (r + 0.5) / rows;
        if (rowY > surfY) break;

        const dNorm = clamp(rowY / Math.max(0.025, surfY), 0, 1);
        // Smooth topographic contour: dense upper-center core tapering smoothly in x & y
        const vertEnv = Math.pow(Math.max(0, 1.0 - Math.pow(dNorm, 1.38)), 0.86);

        // Coherent low-frequency internal harmonic contour bands (zero static noise!)
        const swellA = Math.sin(u * 4.8 - rowY * 9.2 - simClock * 0.62) * 0.088;
        const swellB = Math.cos(u * 8.2 + rowY * 5.8 + simClock * 0.42) * 0.048;

        // Subtle warm highlight lift on active crest swells & PDE wave ripples
        const crestLift =
          Math.exp(-Math.pow((dNorm - 0.64) / 0.24, 2)) *
          (0.035 + pdeEnergy * 0.52) *
          horizEnv;

        const rawI = clamp(
          vertEnv * (0.22 + 0.74 * horizEnv) +
            (swellA + swellB) * vertEnv * horizEnv +
            crestLift +
            pdeEnergy * 0.16 * vertEnv,
          0,
          1,
        );

        // Contrast-shaping curve pow(I, 1.44): deep ember-rust fringes -> copper body ->
        // warm amber-gold core -> ~4-6% restrained soft warm gold-ivory focal highlights
        const intensity = Math.pow(rawI, 1.44);
        if (intensity < 0.06) continue;

        const glyphIdx = mapIntensityToGlyphIndex(intensity, i, r, u);
        const colorIdx = mapIntensityToColorIndex(intensity);
        const drawY = Math.round((r + 0.5) * cellH - halfACH);

        offCtx.drawImage(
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

    // 2. Delicate pinpoint micro-dot wisps peeling cleanly off active crests inside the glass meniscus
    for (let k = 0; k < wisps.length; k += 1) {
      const w = wisps[k];
      const progress = clamp(w.age / w.maxAge, 0, 1);
      const limbMargin = solarLimbReach(clamp(w.x, 0.02, 0.98)) - 0.024 - w.y;
      const limbFade = smoothstep(0.0, 0.055, limbMargin);
      // Smooth bell fade-in & fade-out back into darkness
      const lifeFade = Math.sin(progress * Math.PI);
      const alpha = clamp(lifeFade * limbFade * 0.94, 0, 1);
      if (alpha <= 0.03) continue;

      const drawSize = dotSpriteSize * w.scale;
      const halfDraw = drawSize * 0.5;
      const dx = w.x * pxW - halfDraw;
      const dy = w.y * pxH - halfDraw;

      offCtx.globalAlpha = alpha;
      offCtx.drawImage(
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
    offCtx.globalAlpha = 1;

    lastActiveGlyphCells = activeCells;
    lastFocalPeakCells = focalPeakCells;
  }

  // Pre-warm smooth resting dome + seed 2 delicate coherent wisp streams on the shoulders
  recomputeDomeSurface();
  spawnAmbientStream(0.39);
  spawnAmbientStream(0.61);
  for (let i = 0; i < 14; i += 1) {
    step(0.022);
  }

  return {
    canvas: offCanvas,
    resize,
    step,
    renderToCanvas,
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

// Module-level single-lease registry (guarantees <= 1 WebGL2 context globally)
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
    glassPattern: preset.glassPattern,
    curvature: preset.curvature,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    inViewport: true,
    pageVisible: !document.hidden,
  };

  const asciiSim = createMicroAsciiSunSim();

  let gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch {
    gl = null;
  }

  const telemetry = {
    activeContexts: gl ? 1 : 0,
    webglReady: Boolean(gl),
    paused: state.reducedMotion,
    presetId: state.presetId,
    glassPattern: state.glassPattern,
    fluteCount: 20,
    fluteWidthPx: 72,
    pointerEnergy: 0,
    pulseCount: 0,
    pulseProgress: 0,
    ...asciiSim.getTelemetry(),
  };
  window.__flutedGlassState = telemetry;

  function render2DFallback() {
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5);
    const w = Math.max(240, rect.width || 1200);
    const h = Math.max(120, rect.height || 212);
    asciiSim.resize(w, h, dpr, 4096);
    asciiSim.renderToCanvas();

    const fluteCount = computeFluteCount(w);
    telemetry.fluteCount = fluteCount;
    telemetry.fluteWidthPx = Number((w / fluteCount).toFixed(1));

    const ctx2d = canvas.getContext('2d');
    if (ctx2d) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx2d.fillStyle = '#06070A';
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);

      // Clip to curved clear glass meniscus
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.moveTo(0, 0);
      ctx2d.lineTo(canvas.width, 0);
      for (let x = canvas.width; x >= 0; x -= 8) {
        const nx = x / Math.max(1, canvas.width);
        ctx2d.lineTo(x, solarLimbReach(nx) * canvas.height);
      }
      ctx2d.closePath();
      ctx2d.clip();

      ctx2d.drawImage(asciiSim.canvas, 0, 0, canvas.width, canvas.height);

      // Subtle vertical wide clear-glass specular lines
      const ribPx = canvas.width / fluteCount;
      for (let i = 0; i < fluteCount; i += 1) {
        const rx = i * ribPx + ribPx * 0.08;
        ctx2d.fillStyle = 'rgba(214, 220, 232, 0.04)';
        ctx2d.fillRect(rx, 0, Math.max(1, ribPx * 0.04), canvas.height);
      }
      ctx2d.restore();

      // Hairline lower meniscus
      ctx2d.beginPath();
      for (let x = 0; x <= canvas.width; x += 8) {
        const nx = x / Math.max(1, canvas.width);
        const ly = solarLimbReach(nx) * canvas.height;
        if (x === 0) ctx2d.moveTo(x, ly);
        else ctx2d.lineTo(x, ly);
      }
      ctx2d.strokeStyle = 'rgba(205, 212, 224, 0.13)';
      ctx2d.lineWidth = Math.max(1, dpr * 0.85);
      ctx2d.stroke();

      Object.assign(telemetry, asciiSim.getTelemetry());
      return true;
    }
    return false;
  }

  function enableCssFallback() {
    const drew2d = render2DFallback();
    if (!drew2d) {
      canvas.dataset.fallback = 'css';
    }
    stageEl.dataset.fallback = 'css';
    stageEl.style.setProperty('--fluted-fallback', preset.fallbackGradient);
    telemetry.activeContexts = 0;
    telemetry.webglReady = false;
  }

  if (!gl) {
    enableCssFallback();
    return {
      getState: () => ({ ...state, preset }),
      destroy() {},
    };
  }

  let progPass1;
  let progPass2;
  try {
    progPass1 = createProgram(gl, VERT_SRC, PASS1_FRAG_SRC);
    progPass2 = createProgram(gl, VERT_SRC, PASS2_FRAG_SRC);
  } catch {
    enableCssFallback();
    return null;
  }

  const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const posLoc = gl.getAttribLocation(progPass1, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const fbo = gl.createFramebuffer();
  const fboTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, fboTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const asciiTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, asciiTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u1 = {
    u_asciiWaterTex: gl.getUniformLocation(progPass1, 'u_asciiWaterTex'),
    u_texelStep: gl.getUniformLocation(progPass1, 'u_texelStep'),
  };

  const u2 = Object.fromEntries(
    [
      'u_scatterTex',
      'u_asciiWaterTex',
      'u_aspect',
      'u_angle',
      'u_freq',
      'u_curvature',
      'u_phaseOffset',
      'u_refraction',
      'u_pointer',
      'u_pointerEnergy',
      'u_pointerVel',
      'u_pulse',
      'u_pulseOrigin',
    ].map((k) => [k, gl.getUniformLocation(progPass2, k)]),
  );

  let cssW = 1;
  let cssH = 1;
  let width = 1;
  let height = 1;
  let fboWidth = 1;
  let fboHeight = 1;
  let asciiTexAllocated = false;

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const displayDpr = window.devicePixelRatio || 1;
    // Supersample WebGL surface at >= 2x so tiny refracted micro-ASCII stays tack-sharp even on 1x displays
    const renderDpr = clamp(Math.max(displayDpr, 2.0), 1.5, 2.5);
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    const nextW = Math.max(2, Math.min(maxTexSize, Math.round(cssW * renderDpr)));
    const nextH = Math.max(2, Math.min(maxTexSize, Math.round(cssH * renderDpr)));

    const asciiResized = asciiSim.resize(cssW, cssH, displayDpr, maxTexSize);
    if (asciiResized) {
      asciiTexAllocated = false;
    }

    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    canvas.width = width;
    canvas.height = height;

    fboWidth = Math.max(2, Math.round(width * 0.25));
    fboHeight = Math.max(2, Math.round(height * 0.25));
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fboWidth, fboHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function uploadAsciiTexture() {
    asciiSim.renderToCanvas();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, asciiTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    if (!asciiTexAllocated) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, asciiSim.canvas);
      asciiTexAllocated = true;
    } else {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, asciiSim.canvas);
    }
  }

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

  function renderFrame() {
    resize();
    uploadAsciiTexture();

    const aspect = width / Math.max(1, height);
    const angleRad = (preset.angleDeg * Math.PI) / 180;
    const fluteCount = computeFluteCount(cssW);
    const freq = fluteCount / Math.max(0.25, aspect * Math.cos(angleRad));
    const pulseVal = interaction.pulseActive ? interaction.pulse : 0;

    // Pass 1 -> Localized soft internal scatter FBO derived strictly from ASCII texture
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fboWidth, fboHeight);
    gl.useProgram(progPass1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, asciiTex);
    gl.uniform1i(u1.u_asciiWaterTex, 1);
    gl.uniform2f(u1.u_texelStep, 2.2 / Math.max(1, fboWidth), 2.2 / Math.max(1, fboHeight));
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Pass 2 -> Clear wide-fluted optical glass refracting micro-ASCII Sun & wisps
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(progPass2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(u2.u_scatterTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, asciiTex);
    gl.uniform1i(u2.u_asciiWaterTex, 1);
    gl.uniform1f(u2.u_aspect, aspect);
    gl.uniform1f(u2.u_angle, angleRad);
    gl.uniform1f(u2.u_freq, freq);
    gl.uniform1f(u2.u_curvature, state.curvature);
    gl.uniform1f(u2.u_phaseOffset, preset.phaseOffset);
    gl.uniform1f(u2.u_refraction, preset.refraction);
    gl.uniform2f(u2.u_pointer, interaction.x, interaction.y);
    gl.uniform1f(u2.u_pointerEnergy, interaction.energy);
    gl.uniform2f(u2.u_pointerVel, interaction.vx, interaction.vy);
    gl.uniform1f(u2.u_pulse, pulseVal);
    gl.uniform2f(u2.u_pulseOrigin, interaction.pulseOriginX, interaction.pulseOriginY);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);

    telemetry.fluteCount = fluteCount;
    telemetry.fluteWidthPx = Number((cssW / fluteCount).toFixed(1));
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
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(fboTex);
      gl.deleteTexture(asciiTex);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(progPass1);
      gl.deleteProgram(progPass2);
      telemetry.activeContexts = 0;
    },
  };

  activeLease = api;
  renderFrame();
  syncLoop(false);

  return api;
}
