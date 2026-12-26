/**
 * Single-Lease Two-Pass WebGL2 Semicircular Solar Fluted Glass Engine (v5 Solar Dark)
 * Adapted from HappyCool121/Fluted-Glass-Shader-Showcase GLSL shaders
 * with zero runtime dependencies.
 *
 * v5 Solar Dark Edition:
 *  - Wide horizon semicircular solar limb descending smoothly from the top edge
 *    into deep obsidian space (#06070A) with a fiery molten coronal rim and zero
 *    rectangular cutoff edge.
 *  - Rich molten solar-orange fluted glass refracting a high-density (~240x25,
 *    3,200+ glyphs) live 2D shallow-water ASCII plasma simulation rendered in
 *    blazing yellow (#FFE600 / #FFD000), bright orange (#FF9100 / #FF7700), and
 *    incandescent white-hot specs (#FFFFFF / #FFF9D6) via a crisp 2x DPR
 *    JetBrains Mono sprite atlas.
 *  - Inverted-gravity ASCII solar flare droplets detach downward below the
 *    curved solar limb into dark space, decelerate, and accelerate BACK UPWARD
 *    into the Sun where re-entry excites secondary plasma ripples.
 *  - Strict single-lease WebGL2 context (<= 1 active WebGL2 context globally).
 *  - Pauses requestAnimationFrame when offscreen, document.hidden, or reduced-motion.
 *  - Clean static Canvas2D / CSS fallback when WebGL2 is unavailable.
 */

export const FLUTED_PRESETS = Object.freeze({
  solar_sun: {
    id: 'solar_sun',
    name: 'Solar Sun',
    patternIndex: 0,
    glassPattern: 's_curve',
    colorLeft: '#C93B00',
    colorMid: '#F55E00',
    colorAccent: '#FFA214',
    colorHighlight: '#FFF0B8',
    rightReturnColor: '#D94600',
    creviceTint: '#591000',
    washCenter: 0.5,
    washWidth: 0.34,
    washStrength: 0.72,
    topAccentStrength: 0.68,
    phaseOffset: 0.14,
    fluteWidthPx: 34,
    curvature: 0.19,
    angleDeg: 5.5,
    refraction: 1.72,
    frost: 0.78,
    bottomFade: 0.22,
    fallbackGradient:
      'radial-gradient(ellipse 96% 86% at 50% 0%, #FFB822 0%, #FF6A00 44%, #A82800 68%, #06070A 92%)',
  },
});

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Shared wide-horizon semicircular solar limb reach measured downward from top edge [0..1].
 * At center (nx = 0.5): ~0.82 down the fluted band.
 * At edges  (nx = 0/1): ~0.313 down the fluted band.
 * Center/edge ratio = 2.62x — smooth circular chord leaving generous dark coronal decay.
 */
export function solarLimbReach(nx) {
  const dx = (nx - 0.5) * 2.0;
  return clamp(Math.sqrt(Math.max(0.01, 1.5376 - dx * dx)) - 0.42, 0.22, 0.86);
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 vUv;
void main() {
  vUv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const NOISE_GLSL = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float interleavedGradientNoise(vec2 fragCoord) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(fragCoord, magic.xy)));
}
`;

// PASS 1: Molten solar photosphere & convection plasma backdrop behind the curved glass
const PASS1_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float u_time;
uniform float u_aspect;
uniform float u_phaseOffset;
uniform vec3 u_colorLeft;
uniform vec3 u_colorMid;
uniform vec3 u_colorAccent;
uniform vec3 u_colorHighlight;
uniform vec3 u_rightReturnColor;
uniform vec3 u_creviceTint;
uniform float u_washCenter;
uniform float u_washWidth;
uniform float u_washStrength;
uniform float u_topAccentStrength;
uniform vec2 u_pointer;
uniform float u_pointerEnergy;
uniform vec2 u_pointerVel;
uniform float u_pulse;
uniform vec2 u_pulseOrigin;

${NOISE_GLSL}

void main() {
  float waveAspect = clamp(u_aspect, 1.35, 4.0);
  vec2 p = (vUv - 0.5) * vec2(waveAspect, 1.0);
  vec3 deepSolar = mix(u_colorLeft, u_creviceTint, 0.45);
  vec3 moltenCore = mix(u_colorMid, u_colorAccent, 0.52);

  vec2 ptrDelta = (vUv - u_pointer) * vec2(waveAspect * 0.55, 1.0);
  float ptrField = exp(-dot(ptrDelta, ptrDelta) * 5.2) * u_pointerEnergy;
  vec2 velPush = clamp(u_pointerVel, vec2(-1.6), vec2(1.6)) * (0.14 * ptrField);

  float pulseActive = step(0.001, u_pulse) * step(u_pulse, 0.999);
  float pulseAmp = pulseActive * pow(max(0.0, 1.0 - u_pulse), 1.65);
  float pulseDist = abs(vUv.x - u_pulseOrigin.x);
  float pulseFront = u_pulse * 1.18;
  float pulseRing = exp(-pow((pulseDist - pulseFront) / 0.11, 2.0)) * pulseAmp;

  vec2 flowA = vec2(p.x * 0.52, p.y * 0.92) + vec2(-0.16, 0.06) * u_time - velPush;
  float n1 = snoise(flowA + vec2(u_phaseOffset * 6.0, 0.0));
  float n2 = snoise(flowA * 1.75 + vec2(n1 * 0.72 + 3.1, -n1 * 0.58) + vec2(0.0, -0.11) * u_time);

  float xDiag = vUv.x - (vUv.y - 0.5) * 0.14 + n1 * 0.09 + 0.03 * sin(u_time * 0.30 + vUv.y * 2.4)
    + ptrField * 0.05 * clamp(u_pointerVel.x, -1.0, 1.0)
    + pulseRing * 0.08 * sin((pulseDist - pulseFront) * 26.0);

  // Spherical limb-darkening radial solar field centered above top center
  float dx = (vUv.x - 0.5) * 2.0;
  float topProx = smoothstep(0.08, 1.0, vUv.y + n2 * 0.10);
  float centerRadial = exp(-dx * dx * 1.35) * (0.45 + 0.55 * topProx);

  vec3 col = mix(deepSolar, u_colorLeft, 0.45 + 0.55 * topProx);
  col = mix(col, u_colorMid, clamp(0.32 + 0.68 * centerRadial + n1 * 0.16, 0.0, 1.0));
  col = mix(col, u_rightReturnColor, smoothstep(0.55, 0.96, xDiag) * 0.52);

  // Rolling golden-orange convection bands
  float w1 = sin((p.x * 2.6 + p.y * 1.8) + n1 * 1.6 - u_time * 0.68 + pulseRing * 2.4);
  float w2 = sin((p.x * 1.7 - p.y * 3.1) + n2 * 1.4 - u_time * 0.44);
  col = mix(col, u_creviceTint, smoothstep(0.05, 0.92, -w1) * 0.36);
  col = mix(col, moltenCore, smoothstep(0.22, 0.96, w1) * 0.48);
  col = mix(col, u_colorAccent, smoothstep(0.36, 0.98, w2) * 0.42 * topProx);

  // Radiant upper-center photosphere wash (warm golden core, preserving deep orange contrast for yellow/white ASCII)
  float washDist = (vUv.x - u_washCenter) / u_washWidth;
  float coreGlow = exp(-washDist * washDist) * smoothstep(0.24, 1.0, vUv.y + n2 * 0.08);
  col = mix(col, mix(u_colorAccent, u_colorHighlight, 0.32), coreGlow * u_washStrength * u_topAccentStrength * 0.62);

  // Tactile solar flare glow on pointer & click pulse
  vec3 flareGold = vec3(1.0, 0.78, 0.16);
  vec3 flareHot = vec3(1.0, 0.94, 0.68);
  col = mix(col, flareGold, ptrField * 0.38);
  col = mix(col, flareHot, pulseRing * 0.46);

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);
  fragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}
`;

// PASS 2: Wide semicircular orange fluted-glass Sun refracting dense blazing
// yellow / bright orange / white-spec ASCII plasma into seamless #06070A dark space
const PASS2_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D u_backdropTex;
uniform sampler2D u_asciiWaterTex;
uniform float u_aspect;
uniform float u_angle;
uniform float u_freq;
uniform float u_curvature;
uniform float u_phaseOffset;
uniform float u_refraction;
uniform float u_frost;
uniform float u_bottomFade;
uniform vec3 u_colorAccent;
uniform vec3 u_colorHighlight;
uniform vec3 u_creviceTint;
uniform float u_washCenter;
uniform float u_washWidth;
uniform float u_washStrength;
uniform vec2 u_pointer;
uniform float u_pointerEnergy;
uniform vec2 u_pointerVel;
uniform float u_pulse;
uniform vec2 u_pulseOrigin;

${NOISE_GLSL}

const vec3 SPACE_BG = vec3(6.0 / 255.0, 7.0 / 255.0, 10.0 / 255.0);

float solarLimbReach(float uvx) {
  float dx = (uvx - 0.5) * 2.0;
  return clamp(sqrt(max(0.01, 1.5376 - dx * dx)) - 0.42, 0.22, 0.86);
}

vec2 mirrorUv(vec2 uv) {
  vec2 m = mod(abs(uv), 2.0);
  return vec2(m.x > 1.0 ? 2.0 - m.x : m.x, m.y > 1.0 ? 2.0 - m.y : m.y);
}

vec3 sampleRefracted(vec2 uvR, vec2 uvG, vec2 uvB, vec2 tangentStep) {
  vec3 c0 = vec3(
    texture(u_backdropTex, mirrorUv(uvR)).r,
    texture(u_backdropTex, mirrorUv(uvG)).g,
    texture(u_backdropTex, mirrorUv(uvB)).b
  );
  vec3 c1 = texture(u_backdropTex, mirrorUv(uvG + tangentStep)).rgb;
  vec3 c2 = texture(u_backdropTex, mirrorUv(uvG - tangentStep)).rgb;
  vec3 c3 = texture(u_backdropTex, mirrorUv(uvG + tangentStep * 2.0)).rgb;
  vec3 c4 = texture(u_backdropTex, mirrorUv(uvG - tangentStep * 2.0)).rgb;
  vec3 blur = (c1 + c2) * 0.34 + (c3 + c4) * 0.16;
  return c0 * 0.54 + blur * 0.46;
}

// Crisp single-tap sampler for high-density solar ASCII plasma texture
vec4 sampleAsciiPlasma(vec2 uv) {
  if (uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  vec2 clamped = vec2(clamp(uv.x, 0.0008, 0.9992), clamp(uv.y, 0.0008, 0.9992));
  return texture(u_asciiWaterTex, clamped);
}

void main() {
  float topDepth = 1.0 - vUv.y;
  float limbReach = solarLimbReach(vUv.x);
  float dLimb = topDepth - limbReach;

  // Smooth semicircular solar glass mask (1 inside Sun, 0 in dark space below arc)
  float sunGlassMask = 1.0 - smoothstep(-0.045, 0.035, dLimb);
  float bottomSafety = smoothstep(0.0, 0.042, vUv.y);

  vec2 p = (vUv - 0.5) * vec2(u_aspect, 1.0);
  float ct = cos(u_angle);
  float st = sin(u_angle);
  vec2 baseU = vec2(ct, st);
  vec2 baseV = vec2(-st, ct);

  float u = dot(p, baseU);
  float v = dot(p, baseV);

  // Organic S-curve vertical optical flutes + tactile pointer & click-ripple phase warp
  float ptrDx = vUv.x - u_pointer.x;
  float ptrDy = (vUv.y - u_pointer.y) * 0.65;
  float ptrLocal = exp(-(ptrDx * ptrDx / 0.024 + ptrDy * ptrDy / 0.38)) * u_pointerEnergy;
  float ptrWide = exp(-(ptrDx * ptrDx / 0.068)) * u_pointerEnergy;

  float pulseActive = step(0.001, u_pulse) * step(u_pulse, 0.999);
  float pulseAmp = pulseActive * pow(max(0.0, 1.0 - u_pulse), 1.55);
  float pulseDist = abs(vUv.x - u_pulseOrigin.x);
  float pulseFront = u_pulse * 1.16;
  float pulseEnv = exp(-pow((pulseDist - pulseFront) / 0.078, 2.0)) * pulseAmp;
  float pulseWave = sin((pulseDist - pulseFront) * 34.0) * pulseEnv;

  float sFreq = 2.45;
  float sAmp = max(0.018, u_curvature * 1.15);
  float waveOffset = sAmp * sin(v * sFreq + 0.35);
  float slope = sAmp * sFreq * cos(v * sFreq + 0.35);
  float pointerPhaseWarp = ptrLocal * (0.32 * clamp(u_pointerVel.x * 0.55, -1.0, 1.0) - ptrDx * 2.4);
  float phase = (u + waveOffset) * u_freq + u_phaseOffset + pointerPhaseWarp + pulseWave * 0.34;
  vec2 axisU = normalize(baseU + slope * baseV);
  vec2 axisV = vec2(-axisU.y, axisU.x);

  float fluteId = floor(phase);
  float t = fract(phase);
  float fw = max(fwidth(phase), 0.0018);

  // Reeded convex cylindrical optical profile
  float leftSeam = smoothstep(0.0, max(0.036, fw * 2.0), t);
  float rightEdge = smoothstep(1.0, 1.0 - max(0.022, fw * 1.6), t);
  float seam = leftSeam * rightEdge;
  float edgeShadow = smoothstep(0.0, 0.11, t) * smoothstep(1.0, 0.90, t);

  float s = pow(clamp(t, 0.0001, 1.0), 0.72);
  float nx = mix(-0.88, 0.96, s);
  float bevelL = 1.0 - smoothstep(0.0, 0.17, t);
  float bevelR = smoothstep(0.79, 1.0, t);
  nx = mix(nx, -0.992, bevelL * 0.56);
  nx = mix(nx, 0.994, bevelR * 0.46);
  float nxFlute = clamp(nx * 1.05, -0.994, 0.995);
  float nyFlute = 0.055 * sin(v * 2.1 + fluteId * 0.95);
  float nzFlute = sqrt(max(0.035, 1.0 - min(0.965, nxFlute * nxFlute * 0.84 + nyFlute * nyFlute)));

  vec2 nScreenXY = nxFlute * axisU + nyFlute * axisV;
  vec3 N = normalize(vec3(nxFlute, nyFlute, nzFlute));
  vec3 Nscreen = normalize(vec3(nScreenXY, nzFlute));

  // Snell's law RGB refraction & chromatic dispersion
  float localRefraction = u_refraction * (1.0 + ptrLocal * 0.32 + pulseEnv * 0.42);
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float dispSpread = 0.072 * min(localRefraction, 2.5) + (ptrLocal * 0.038 + pulseEnv * 0.055);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.12, 1.46 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);
  vec3 refrB = refract(incident, Nscreen, 1.0 / (1.58 + dispSpread));

  float bevelLensAmp = 1.0 + 1.45 * (bevelL + bevelR);
  float opticalThickness = 0.20 * localRefraction * bevelLensAmp;
  vec2 aspectScale = vec2(1.0 / max(u_aspect, 0.25), 1.0);

  vec2 uvR = vUv + refrR.xy * opticalThickness * aspectScale;
  vec2 uvG = vUv + refrG.xy * opticalThickness * aspectScale;
  vec2 uvB = vUv + refrB.xy * opticalThickness * aspectScale;

  // 1. Molten orange frosted solar glass body from Pass 1 backdrop
  vec2 tangentStep = axisV * (0.0076 * clamp(localRefraction, 0.25, 2.2) * u_frost) * aspectScale;
  vec3 refractedCol = sampleRefracted(uvR, uvG, uvB, tangentStep);

  // Subtle solar-limb deepening near the semicircular edge so the blazing inner core & rim pop
  float innerRimBand = smoothstep(-0.26, 0.0, dLimb);
  refractedCol = mix(refractedCol, refractedCol * vec3(0.86, 0.56, 0.32) + vec3(0.14, 0.03, 0.0), innerRimBand * 0.44);

  // Warm molten golden bevel shimmer + internal lens caustics
  float edgeDispMask = clamp(bevelL * 0.92 + bevelR * 0.82, 0.0, 1.0);
  vec3 solarPrism = mix(vec3(1.0, 0.38, 0.02), vec3(1.0, 0.86, 0.24), smoothstep(0.12, 0.88, t));
  refractedCol = mix(
    refractedCol,
    mix(u_colorHighlight, solarPrism, 0.55),
    edgeDispMask * (0.14 + 0.24 * ptrLocal + 0.28 * pulseEnv) * min(localRefraction, 2.2)
  );

  float causticPrimary = exp(-pow((t - 0.24) / 0.10, 2.0));
  float causticSecondary = exp(-pow((t - 0.78) / 0.06, 2.0));
  float causticEnergy = clamp(
    (causticPrimary * 0.14 + causticSecondary * 0.09) * clamp(localRefraction, 0.0, 2.2) * seam
      + (ptrWide * 0.22 + pulseEnv * 0.30) * causticPrimary * seam,
    0.0,
    0.65
  );
  refractedCol = mix(refractedCol, vec3(1.0, 0.76, 0.20), causticEnergy * 0.65);

  // 2. High-density emissive Snell-refracted blazing yellow / bright orange / white-spec ASCII plasma
  float asciiBevelAmp = 1.0 + 1.15 * (bevelL + bevelR);
  float asciiThickness = 0.095 * localRefraction * asciiBevelAmp * sunGlassMask;
  vec2 asciiDispCenter = refrG.xy * asciiThickness * aspectScale;
  vec2 asciiDispR = (refrR.xy - refrG.xy) * (1.25 + 1.05 * edgeDispMask) * asciiThickness * aspectScale;
  vec2 asciiDispB = (refrB.xy - refrG.xy) * (0.42 + 0.35 * edgeDispMask) * asciiThickness * aspectScale;

  vec2 asciiUvR = vUv + asciiDispCenter + asciiDispR;
  vec2 asciiUvG = vUv + asciiDispCenter;
  vec2 asciiUvB = vUv + asciiDispCenter + asciiDispB;

  vec4 aR = sampleAsciiPlasma(asciiUvR);
  vec4 aG = sampleAsciiPlasma(asciiUvG);
  vec4 aB = sampleAsciiPlasma(asciiUvB);
  float asciiCoverage = max(aG.a, max(aR.a, aB.a));

  // Keep Snell dispersion strictly fiery solar (red-orange -> electric yellow -> pure white core,
  // zero cold cyan/blue fringe when white specs refract near reed bevels)
  float safeBlueAlpha = min(aB.a, min(aR.a, aG.a));
  float safeBlueVal = min(aB.b, min(aR.r, aG.g));
  vec3 asciiRgb = vec3(aR.r, aG.g, safeBlueVal);

  // Keep molten orange glass deep enough behind glyphs so yellow/orange/white ASCII waves blaze dramatically
  vec3 glassBase = refractedCol * vec3(0.76, 0.64, 0.50);
  vec3 asciiBlended = vec3(
    mix(glassBase.r, min(1.0, aR.r * 1.14), aR.a * 0.96),
    mix(glassBase.g, min(1.0, aG.g * 1.14), aG.a * 0.96),
    mix(glassBase.b, min(1.0, safeBlueVal * 1.08), safeBlueAlpha * 0.95)
  );
  float asciiLum = dot(asciiRgb, vec3(0.30, 0.55, 0.15)) * asciiCoverage;
  vec3 refractedSolar = clamp(asciiBlended + asciiRgb * (asciiLum * 0.22), 0.0, 1.0);

  // 3. Warm golden-amber Schlick Fresnel & cylindrical reed speculars (zero blue/grey wash)
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.46, 0.38, 0.80));
  vec3 H = normalize(L + V);
  vec3 L2 = normalize(vec3(0.60, -0.26, 0.75));
  vec3 H2 = normalize(L2 + V);
  vec3 Lp = normalize(vec3(clamp(-ptrDx * 3.8, -0.92, 0.92), clamp(-ptrDy * 1.6, -0.5, 0.5), 0.76));
  vec3 Hp = normalize(Lp + V);

  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float NdotH2 = clamp(dot(N, H2), 0.0, 1.0);
  float NdotHp = clamp(dot(N, Hp), 0.0, 1.0);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.2);

  float pointerSpec = (pow(NdotHp, 18.0) * 0.45 + pow(NdotHp, 56.0) * 0.68) * ptrWide;
  float rippleSpec = pow(NdotH, 16.0) * 0.58 * pulseEnv;
  float spec = pow(NdotH, 10.0) * 0.22 + pow(NdotH, 42.0) * 0.52 + pow(NdotH2, 30.0) * 0.18 * min(u_refraction, 1.8) + pointerSpec + rippleSpec;
  float shoulder = smoothstep(0.02, 0.10, t) * smoothstep(0.28, 0.09, t) * (0.20 + 0.18 * (ptrWide + pulseEnv));
  float reflectionAmt = clamp(((spec + shoulder) * (0.28 + 0.72 * seam) + fresnel * 0.22 * min(localRefraction, 1.8) * seam) * 0.92, 0.0, 1.0);

  vec3 warmSpecColor = vec3(1.0, 0.88, 0.52);
  float specPreserve = mix(1.0, 0.42, asciiCoverage);
  vec3 litCol = mix(refractedSolar, warmSpecColor, reflectionAmt * 0.56 * specPreserve);

  // Tactile solar flare rim highlight along curved reed bevels
  vec3 flareAccent = mix(vec3(1.0, 0.54, 0.04), vec3(1.0, 0.92, 0.42), smoothstep(0.15, 0.85, t));
  litCol = mix(litCol, flareAccent, clamp((ptrLocal * 0.26 + pulseEnv * 0.36) * edgeDispMask * seam, 0.0, 0.48));

  // Deep burnt-crimson-orange flute crevice ribs carving clear vertical cylindrical reeds
  vec3 deepRibTint = mix(refractedSolar * 0.48 + u_creviceTint * 0.52, u_creviceTint * 0.72, 0.36);
  float seamMix = mix(0.46, 1.0, seam);
  float aoMix = mix(0.72, 1.0, edgeShadow);
  litCol = mix(deepRibTint, litCol, seamMix * aoMix);

  // Delicate golden-white edge catch along each glass reed
  float glassEdgeCatch = exp(-pow((t - 0.062) / 0.017, 2.0)) * clamp(u_refraction, 0.25, 2.0);
  litCol = mix(litCol, vec3(1.0, 0.92, 0.64), clamp(glassEdgeCatch * 0.46 * specPreserve, 0.0, 0.82));

  // 4. Curved semicircular solar limb + fiery coronal glow melting cleanly into #06070A dark space
  float corona = exp(-max(0.0, dLimb + 0.008) * 19.5) * smoothstep(0.18, -0.02, dLimb) * bottomSafety;
  float coronaFluteMod = 0.86 + 0.14 * (causticPrimary * seam);
  vec3 coronaColor = mix(vec3(0.46, 0.08, 0.01), vec3(1.0, 0.44, 0.04), pow(corona, 0.78));
  vec3 spaceWithCorona = mix(SPACE_BG, coronaColor, clamp(corona * 0.74 * coronaFluteMod, 0.0, 0.80));

  vec3 finalCol = mix(spaceWithCorona, litCol, sunGlassMask);

  // Fiery golden-orange rim energy right along the curved semicircular solar horizon
  float limbRim = exp(-pow((dLimb + 0.006) / 0.042, 2.0)) * bottomSafety;
  finalCol = clamp(finalCol + vec3(1.0, 0.48, 0.06) * limbRim * 0.22 * (0.72 + 0.28 * seam), 0.0, 1.0);

  // 5. Inverted-gravity ASCII flare droplets dipping below the curved solar limb into dark space
  float emergingWeight = (1.0 - sunGlassMask) * smoothstep(0.0, 0.038, vUv.y);
  if (emergingWeight > 0.004) {
    vec2 dropUv = mix(vUv, asciiUvG, smoothstep(0.14, -0.02, dLimb));
    vec4 dropSample = sampleAsciiPlasma(dropUv);
    vec3 dropGlow = dropSample.rgb * 1.08;
    finalCol = mix(finalCol, clamp(dropGlow, 0.0, 1.0), dropSample.a * emergingWeight * 0.98);
  }

  // Guarantee exact #06070A obsidian edge on the very lowest 1.2% so zero rectangular seam can ever appear
  finalCol = mix(SPACE_BG, finalCol, smoothstep(0.0, 0.014, vUv.y));

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.4 / 255.0);
  fragColor = vec4(clamp(finalCol + dither, 0.0, 1.0), 1.0);
}
`;

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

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
 * High-Density Live 2D Semicircular Solar ASCII Plasma Simulation
 *
 * - Curved upside-down solar photosphere clinging to the top edge (y = 0)
 *   whose resting meniscus follows `solarLimbReach(nx)` (~82% at center, ~31% at edges).
 * - High-density JetBrains Mono grid (~6px x 8.5px spacing -> ~240x25, 3,200+ active glyphs
 *   on 1440px) blitted from a crisp 2x DPR pre-baked sprite atlas for smooth 60fps.
 * - Blazing incandescent palette:
 *     ~15%-20% pure white-hot specs (#FFFFFF / #FFF9D6)
 *     ~45% electric blazing yellow (#FFE600 / #FFD000 / #FFB800)
 *     ~35%-40% bright incandescent orange (#FF9100 / #FF7700 / #FF5500)
 * - Inverted-gravity solar flare droplets detach downward below the curved limb into
 *   dark space, decelerate, and accelerate BACK UPWARD into the Sun!
 */
function createSolarAsciiPlasmaSim() {
  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d', { alpha: true });

  const atlasCanvas = document.createElement('canvas');
  const atlasCtx = atlasCanvas.getContext('2d', { alpha: true });

  const GLYPHS = ['≈', '~', '*', '+', '#', '=', '◦', 'o', ':', '-', '·'];
  const COLORS = [
    '#FFFFFF', // 0: pure incandescent white spec
    '#FFF9D6', // 1: white-hot cream spec
    '#FFE600', // 2: electric blazing yellow
    '#FFD000', // 3: bright solar yellow
    '#FFB800', // 4: warm golden yellow
    '#FF9100', // 5: vivid bright orange
    '#FF7700', // 6: blazing solar orange
    '#FF5500', // 7: molten flare orange
  ];

  // Glyph indices for quick lookup
  const G_WAVE2 = 0; // ≈
  const G_WAVE1 = 1; // ~
  const G_STAR = 2;  // *
  const G_PLUS = 3;  // +
  const G_HASH = 4;  // #
  const G_EQ = 5;    // =
  const G_RING = 6;  // ◦
  const G_O = 7;     // o
  const G_COLON = 8; // :
  const G_DASH = 9;  // -
  const G_DOT = 10;  // ·

  const DROP_GLYPH_INDICES = [G_STAR, G_RING, G_PLUS, G_COLON, G_DOT];

  let cols = 240;
  let rows = 25;
  let pxW = 1440;
  let pxH = 212;
  let cssW = 1440;
  let cssH = 212;
  let dpr = 1;
  let atlasCW = 12;
  let atlasCH = 14;
  let atlasFontPx = 0;
  let atlasDirty = true;

  let h = new Float32Array(cols);
  let v = new Float32Array(cols);
  let surface = new Float32Array(cols);

  const droplets = [];
  const MAX_DROPLETS = 64;
  let simClock = 2.15;
  let nextAmbientDripAt = 2.35;
  let dripSeq = 0;
  let totalDropletsSpawned = 0;
  let disturbanceCount = 0;
  let lastActiveGlyphCells = 0;
  let lastWaveEnergy = 0;

  function hashRand(seed) {
    let n = Math.imul((seed | 0) ^ 0x45d9f3b, 0x27d4eb2d);
    n = Math.imul(n ^ (n >>> 15), 0x165667b1);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function rebuildAtlas() {
    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const fontPx = Math.max(8, Math.round(Math.min(cellH * 1.04, cellW * 1.56)));
    atlasCW = Math.max(8, Math.ceil(cellW * 1.5));
    atlasCH = Math.max(10, Math.ceil(cellH * 1.38));
    atlasFontPx = fontPx;

    atlasCanvas.width = atlasCW * GLYPHS.length;
    atlasCanvas.height = atlasCH * COLORS.length;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    atlasCtx.font = `600 ${fontPx}px ${MONO_FONT}`;
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';

    for (let ci = 0; ci < COLORS.length; ci += 1) {
      atlasCtx.fillStyle = COLORS[ci];
      const cy = (ci + 0.5) * atlasCH;
      for (let gi = 0; gi < GLYPHS.length; gi += 1) {
        const cx = (gi + 0.5) * atlasCW;
        atlasCtx.fillText(GLYPHS[gi], cx, cy);
      }
    }
    atlasDirty = false;
  }

  function markFontDirty() {
    atlasDirty = true;
  }

  function ambientSurfaceOffset(nx, t) {
    return (
      0.044 * Math.sin(nx * 11.4 - t * 1.72) +
      0.028 * Math.sin(nx * 21.8 + t * 1.24 + 0.8) +
      0.016 * Math.cos(nx * 34.6 - t * 2.35)
    );
  }

  function recomputeSurface() {
    const denom = Math.max(1, cols - 1);
    let energySum = 0;
    for (let i = 0; i < cols; i += 1) {
      const nx = i / denom;
      const limb = solarLimbReach(nx);
      // Keep turbulent plasma meniscus strictly inside the curved semicircular glass limb
      // so only individual inverted-gravity flare droplets emerge cleanly into dark space
      const waveScale = 0.45 + 0.40 * clamp((limb - 0.28) / 0.54, 0, 1);
      const amb = ambientSurfaceOffset(nx, simClock) * waveScale;
      surface[i] = clamp(limb - 0.036 + amb + h[i] * 0.34, 0.14, limb - 0.014);
      energySum += h[i] * h[i] + v[i] * v[i] * 0.04;
    }
    lastWaveEnergy = Math.sqrt(energySum / cols);
  }

  function resize(nextCssW, nextCssH, nextDpr) {
    const safeW = Math.max(240, nextCssW);
    const safeH = Math.max(120, nextCssH);
    const nextPxW = Math.max(2, Math.round(safeW * nextDpr));
    const nextPxH = Math.max(2, Math.round(safeH * nextDpr));
    const targetCols = clamp(Math.round(safeW / 6.0), 66, 248);
    const targetRows = clamp(Math.round(safeH / 8.5), 18, 28);

    cssW = safeW;
    cssH = safeH;

    if (
      nextPxW === pxW &&
      nextPxH === pxH &&
      nextDpr === dpr &&
      targetCols === cols &&
      targetRows === rows &&
      offCanvas.width === nextPxW &&
      offCanvas.height === nextPxH
    ) {
      return false;
    }

    pxW = nextPxW;
    pxH = nextPxH;
    dpr = nextDpr;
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
      surface = new Float32Array(cols);
    }
    rows = targetRows;
    atlasDirty = true;
    recomputeSurface();
    return true;
  }

  function spawnDroplet(nx, yStart, vx, vy, hot = false) {
    if (droplets.length >= MAX_DROPLETS) {
      droplets.shift();
    }
    dripSeq += 1;
    const r = hashRand(dripSeq * 97 + Math.floor(simClock * 60));
    const glyphIdx =
      hot && r > 0.35
        ? r > 0.68
          ? G_STAR
          : G_PLUS
        : DROP_GLYPH_INDICES[Math.floor(r * DROP_GLYPH_INDICES.length)];
    const colorIdx = hot ? (r > 0.45 ? 0 : 2) : r > 0.62 ? 2 : r > 0.3 ? 5 : 1;
    droplets.push({
      x: clamp(nx, 0.02, 0.98),
      y: clamp(yStart, 0.24, 0.94),
      vx,
      vy, // positive = arcing downward into dark corona; inverted gravity accelerates vy negative (UPWARD into Sun!)
      glyphIdx,
      colorIdx,
      age: 0,
      maxAge: 2.6,
    });
    totalDropletsSpawned += 1;
  }

  function spawnAmbientDrip(preferredNx = null) {
    recomputeSurface();
    dripSeq += 1;
    let bestCol = Math.floor(
      clamp(preferredNx !== null ? preferredNx : 0.06 + hashRand(dripSeq * 131 + 17) * 0.88, 0.04, 0.96) * (cols - 1),
    );
    if (preferredNx === null) {
      let bestSurf = -1;
      const start = Math.max(2, bestCol - 12);
      const end = Math.min(cols - 3, bestCol + 12);
      for (let i = start; i <= end; i += 1) {
        if (surface[i] > bestSurf) {
          bestSurf = surface[i];
          bestCol = i;
        }
      }
    }
    const nx = bestCol / Math.max(1, cols - 1);
    const r1 = hashRand(dripSeq * 41 + 9);
    const r2 = hashRand(dripSeq * 73 + 5);
    const limbAtCol = solarLimbReach(nx);
    const roomBelow = Math.max(0.10, 0.95 - limbAtCol);
    const vy = Math.min(0.68, (0.36 + r1 * 0.28) * Math.sqrt(roomBelow / 0.22));
    const vx = (r2 - 0.5) * 0.05;
    spawnDroplet(nx, limbAtCol + 0.012, vx, vy, r1 > 0.56);
    v[bestCol] -= 0.22;
  }

  function injectPointerWake(nx, vxNorm, vyNorm, energy) {
    if (energy <= 0.01) return;
    const centerCol = clamp(nx, 0, 1) * (cols - 1);
    const speed = Math.min(3.8, Math.hypot(vxNorm, vyNorm));
    const radius = Math.max(3.5, cols * 0.036);
    const minC = Math.max(0, Math.floor(centerCol - radius * 2.2));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 2.2));
    const impulse = clamp(vyNorm * 0.58 + Math.abs(vxNorm) * 0.46, -1.8, 1.8) * energy;

    for (let i = minC; i <= maxC; i += 1) {
      const dist = (i - centerCol) / radius;
      const w = Math.exp(-dist * dist);
      const dirTerm = (i - centerCol) * clamp(vxNorm, -1.6, 1.6) * 0.14 * w;
      v[i] = clamp(v[i] + (impulse * 0.78 + dirTerm) * w, -3.6, 3.6);
    }
    disturbanceCount += 1;

    if (speed > 0.32 && droplets.length < MAX_DROPLETS) {
      const colIdx = clamp(Math.round(centerCol), 0, cols - 1);
      const r = hashRand(disturbanceCount * 53 + colIdx);
      if (r > 0.28) {
        const dropVy = 0.36 + Math.min(0.42, speed * 0.13);
        const dropVx = clamp(vxNorm * 0.06, -0.15, 0.15) + (r - 0.5) * 0.05;
        spawnDroplet(nx, surface[colIdx] + 0.015, dropVx, dropVy, r > 0.55);
      }
    }
  }

  function injectClickSplash(nx) {
    recomputeSurface();
    const centerCol = clamp(nx, 0.02, 0.98) * (cols - 1);
    const radius = Math.max(4.5, cols * 0.044);
    const minC = Math.max(0, Math.floor(centerCol - radius * 3.0));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 3.0));

    for (let i = minC; i <= maxC; i += 1) {
      const d = (i - centerCol) / radius;
      const mexicanHat = (1.0 - 1.35 * d * d) * Math.exp(-0.55 * d * d);
      h[i] = clamp(h[i] - mexicanHat * 0.14, -0.28, 0.24);
      v[i] = clamp(v[i] - mexicanHat * 1.55, -3.8, 3.8);
    }
    disturbanceCount += 1;

    const colIdx = clamp(Math.round(centerCol), 0, cols - 1);
    const baseY = solarLimbReach(nx) + 0.014;
    const burstCount = 14;
    for (let k = 0; k < burstCount; k += 1) {
      const frac = (k / (burstCount - 1)) * 2 - 1;
      const jitter = hashRand(disturbanceCount * 101 + k * 29);
      const dropVx = frac * (0.11 + jitter * 0.07);
      const dropVy = 0.42 + (1 - Math.abs(frac) * 0.42) * (0.28 + jitter * 0.16);
      spawnDroplet(
        clamp(nx + frac * 0.028, 0.02, 0.98),
        baseY + jitter * 0.026,
        dropVx,
        dropVy,
        k % 2 === 0,
      );
    }
  }

  function step(dt) {
    const safeDt = clamp(dt, 0.001, 0.05);
    simClock += safeDt;

    // 1. 1D damped shallow-water plasma wave PDE
    const subSteps = 2;
    const subDt = safeDt / subSteps;
    const c2 = 220.0;
    const springK = 7.4;
    const damping = 1.65;

    for (let s = 0; s < subSteps; s += 1) {
      for (let i = 0; i < cols; i += 1) {
        const left = i > 0 ? h[i - 1] : h[i];
        const right = i < cols - 1 ? h[i + 1] : h[i];
        const lap = left + right - 2 * h[i];
        const acc = c2 * lap - springK * h[i] - damping * v[i];
        v[i] += acc * subDt;
      }
      for (let i = 0; i < cols; i += 1) {
        h[i] = clamp(h[i] + v[i] * subDt, -0.28, 0.24);
      }
    }

    recomputeSurface();

    // 2. Frequent autonomous solar flare droplets along the curved limb
    if (simClock >= nextAmbientDripAt) {
      spawnAmbientDrip();
      if (droplets.length < 14) {
        spawnAmbientDrip();
      }
      dripSeq += 1;
      nextAmbientDripAt = simClock + 0.44 + hashRand(dripSeq * 61 + 3) * 0.34;
    }

    // 3. Inverted-gravity droplets (ay < 0 -> fall UPWARD back into the curved Sun!)
    const invertedGravity = -1.45;
    for (let i = droplets.length - 1; i >= 0; i -= 1) {
      const d = droplets[i];
      d.age += safeDt;
      d.vy += invertedGravity * safeDt;
      d.x += d.vx * safeDt;
      d.y += d.vy * safeDt;
      d.vx *= Math.exp(-safeDt * 1.05);

      if (d.y > 0.95) {
        d.y = 0.95;
        if (d.vy > 0) d.vy *= -0.4;
      }

      const colIdx = clamp(Math.round(d.x * (cols - 1)), 0, cols - 1);
      const localMeniscus = surface[colIdx];

      // Re-entry back into curved solar limb sparks secondary plasma ripples
      if (d.vy < 0 && d.y <= localMeniscus + 0.01 && d.age > 0.14) {
        const impact = clamp(Math.abs(d.vy) * 0.88, 0.22, 1.05);
        v[colIdx] = clamp(v[colIdx] - impact, -3.4, 3.4);
        if (colIdx > 0) v[colIdx - 1] = clamp(v[colIdx - 1] - impact * 0.56, -3.4, 3.4);
        if (colIdx < cols - 1) v[colIdx + 1] = clamp(v[colIdx + 1] - impact * 0.56, -3.4, 3.4);
        droplets.splice(i, 1);
        continue;
      }

      if (d.age > d.maxAge || d.x < -0.02 || d.x > 1.02 || d.y < 0.02) {
        droplets.splice(i, 1);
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
    const cellNormH = 1 / rows;
    const denomCols = Math.max(1, cols - 1);

    let activeCells = 0;

    // 1. Dense blazing solar plasma waves filling the curved semicircular Sun interior
    for (let i = 0; i < cols; i += 1) {
      const nx = i / denomCols;
      const surfY = surface[i];
      const leftS = i > 0 ? surface[i - 1] : surfY;
      const rightS = i < cols - 1 ? surface[i + 1] : surfY;
      const slope = (rightS - leftS) * cols * 0.32;
      const curv = (leftS + rightS - 2 * surfY) * cols * 0.5;
      const localEnergy = Math.abs(h[i]) * 6.0 + Math.abs(v[i]) * 0.62;
      const dxCenter = Math.abs(nx - 0.5) * 2.0; // 0 at center, 1 at edges
      const centerHeat = Math.max(0, 1.0 - dxCenter * 0.85);
      const cx = (i + 0.5) * cellW;
      const drawX = Math.round(cx - halfACW);

      for (let r = 0; r < rows; r += 1) {
        const rowY = (r + 0.5) / rows;
        if (rowY > surfY) continue;

        const distToMeniscus = surfY - rowY;
        const isMeniscus = distToMeniscus <= cellNormH * 1.05;
        const depth = clamp(rowY / Math.max(0.14, surfY), 0, 1);

        // Multi-scale turbulent solar plasma wave field
        const wA = Math.sin(nx * 24.0 - rowY * 14.5 - simClock * 2.2 + slope * 0.85);
        const wB = Math.cos(nx * 41.0 + rowY * 18.5 + simClock * 1.55 - curv * 0.75);
        const wC = Math.sin(nx * 13.5 + rowY * 25.0 - simClock * 2.75);
        const plasma = wA * 0.56 + wB * 0.34 + wC * 0.28; // ~[-1.18, +1.18]
        const heatScore = plasma + centerHeat * (0.40 - depth * 0.16) + localEnergy * 0.45;
        const specRoll = hashRand(((i * 73856093) ^ (r * 19349663) ^ Math.floor(simClock * 6)) & 0x7fffffff);

        let glyphIdx = -1;
        let colorIdx = 3;

        if (isMeniscus) {
          // Blazing turbulent semicircular solar horizon rim
          if (localEnergy > 0.48 || heatScore > 0.86 || specRoll > 0.84) {
            glyphIdx = specRoll > 0.55 ? G_STAR : G_PLUS;
            colorIdx = specRoll > 0.35 ? 0 : 1; // pure white-hot specs
          } else if (Math.abs(slope) > 0.24 || heatScore > 0.12) {
            glyphIdx = (i + r) % 2 === 0 ? G_WAVE2 : G_WAVE1;
            colorIdx = heatScore > 0.45 ? 2 : 3; // electric blazing yellow
          } else {
            glyphIdx = (i + Math.floor(simClock * 4)) % 3 === 0 ? G_RING : G_WAVE1;
            colorIdx = 5; // bright orange flare rim
          }
        } else {
          // Dense interior boiling convection layers (~92% occupancy!)
          if (heatScore > 0.94 || (heatScore > 0.42 && specRoll > 0.88)) {
            // Incandescent white-hot plasma specs (~16-20%)
            glyphIdx = specRoll > 0.65 ? G_STAR : specRoll > 0.34 ? G_PLUS : specRoll > 0.15 ? G_RING : G_HASH;
            colorIdx = specRoll > 0.42 ? 0 : 1;
          } else if (heatScore > 0.08) {
            // Blazing bright solar yellow wave bands (~45%)
            if (heatScore > 0.62) {
              glyphIdx = (i + r) % 3 === 0 ? G_HASH : G_WAVE2;
              colorIdx = 2; // #FFE600
            } else if (heatScore > 0.32) {
              glyphIdx = Math.abs(slope) > 0.22 ? G_WAVE1 : G_WAVE2;
              colorIdx = 3; // #FFD000
            } else {
              glyphIdx = (i + r) % 2 === 0 ? G_EQ : G_WAVE1;
              colorIdx = 4; // #FFB800
            }
          } else if (heatScore > -0.78) {
            // Vivid incandescent bright orange solar plasma (~35-40%)
            if (heatScore > -0.22) {
              glyphIdx = (i + r) % 2 === 0 ? G_WAVE1 : G_EQ;
              colorIdx = 5; // #FF9100
            } else if (heatScore > -0.52) {
              glyphIdx = (i + r) % 3 === 0 ? G_O : G_DASH;
              colorIdx = 6; // #FF7700
            } else {
              glyphIdx = (i + r) % 2 === 0 ? G_COLON : G_DOT;
              colorIdx = 7; // #FF5500
            }
          } else {
            // Organic micro convection trough (~6% sparse breathing pockets so wave bands stay dynamic)
            if (specRoll > 0.52) {
              glyphIdx = G_DOT;
              colorIdx = 7;
            }
          }
        }

        if (glyphIdx >= 0) {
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
        }
      }
    }

    // 2. Inverted-gravity ASCII solar flare droplets arcing below the curved limb & rising back up
    for (let k = 0; k < droplets.length; k += 1) {
      const d = droplets[k];
      const dx = d.x * pxW;
      const dy = d.y * pxH;
      const fade = clamp(1 - d.age / d.maxAge, 0.32, 1);

      offCtx.globalAlpha = fade;

      // Glowing trailing spark behind fast flare droplets
      if (Math.abs(d.vy) > 0.18) {
        const trailX = Math.round(dx - d.vx * pxW * 0.032 - halfACW);
        const trailY = Math.round(dy - d.vy * pxH * 0.044 - halfACH);
        const trailColor = d.vy < 0 ? 2 : 5;
        offCtx.globalAlpha = fade * 0.65;
        offCtx.drawImage(
          atlasCanvas,
          G_DOT * atlasCW,
          trailColor * atlasCH,
          atlasCW,
          atlasCH,
          trailX,
          trailY,
          atlasCW,
          atlasCH,
        );
        offCtx.globalAlpha = fade;
      }

      // Brighten droplets as they accelerate back upward into the Sun!
      const liveColorIdx = d.vy < -0.15 ? (d.colorIdx === 5 ? 2 : 0) : d.colorIdx;
      offCtx.drawImage(
        atlasCanvas,
        d.glyphIdx * atlasCW,
        liveColorIdx * atlasCH,
        atlasCW,
        atlasCH,
        Math.round(dx - halfACW),
        Math.round(dy - halfACH),
        atlasCW,
        atlasCH,
      );
      activeCells += 1;
    }
    offCtx.globalAlpha = 1;

    lastActiveGlyphCells = activeCells;
  }

  // Pre-warm initial resting wave state + seed 12 active flare droplets along the curved limb
  recomputeSurface();
  const seedXs = [0.09, 0.17, 0.25, 0.33, 0.41, 0.48, 0.54, 0.62, 0.70, 0.78, 0.85, 0.92];
  for (let s = 0; s < seedXs.length; s += 1) {
    spawnAmbientDrip(seedXs[s]);
  }
  for (let i = 0; i < 16; i += 1) {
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
      return {
        asciiWaterReady: true,
        asciiCols: cols,
        asciiRows: rows,
        activeGlyphCells: lastActiveGlyphCells,
        activeDroplets: droplets.length,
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

  const asciiSim = createSolarAsciiPlasmaSim();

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
    pointerEnergy: 0,
    pulseCount: 0,
    pulseProgress: 0,
    ...asciiSim.getTelemetry(),
  };
  window.__flutedGlassState = telemetry;

  function render2DFallback() {
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, rect.width || 1200);
    const h = Math.max(120, rect.height || 212);
    asciiSim.resize(w, h, dpr);
    asciiSim.renderToCanvas();

    const ctx2d = canvas.getContext('2d');
    if (ctx2d) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx2d.fillStyle = '#06070A';
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);

      // Draw curved semicircular molten solar glow
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.moveTo(0, 0);
      ctx2d.lineTo(canvas.width, 0);
      for (let x = canvas.width; x >= 0; x -= 8) {
        const nx = x / Math.max(1, canvas.width);
        ctx2d.lineTo(x, solarLimbReach(nx) * canvas.height);
      }
      ctx2d.closePath();
      const grad = ctx2d.createRadialGradient(
        canvas.width * 0.5,
        0,
        canvas.height * 0.05,
        canvas.width * 0.5,
        0,
        canvas.width * 0.58,
      );
      grad.addColorStop(0, '#FFAA1A');
      grad.addColorStop(0.55, '#E85200');
      grad.addColorStop(1, '#7A1A00');
      ctx2d.fillStyle = grad;
      ctx2d.fill();
      ctx2d.restore();

      ctx2d.drawImage(asciiSim.canvas, 0, 0);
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

  const u1 = Object.fromEntries(
    [
      'u_time',
      'u_aspect',
      'u_phaseOffset',
      'u_colorLeft',
      'u_colorMid',
      'u_colorAccent',
      'u_colorHighlight',
      'u_rightReturnColor',
      'u_creviceTint',
      'u_washCenter',
      'u_washWidth',
      'u_washStrength',
      'u_topAccentStrength',
      'u_pointer',
      'u_pointerEnergy',
      'u_pointerVel',
      'u_pulse',
      'u_pulseOrigin',
    ].map((k) => [k, gl.getUniformLocation(progPass1, k)]),
  );

  const u2 = Object.fromEntries(
    [
      'u_backdropTex',
      'u_asciiWaterTex',
      'u_aspect',
      'u_angle',
      'u_freq',
      'u_curvature',
      'u_phaseOffset',
      'u_refraction',
      'u_frost',
      'u_bottomFade',
      'u_colorAccent',
      'u_colorHighlight',
      'u_creviceTint',
      'u_washCenter',
      'u_washWidth',
      'u_washStrength',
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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    const nextW = Math.max(2, Math.round(cssW * dpr));
    const nextH = Math.max(2, Math.round(cssH * dpr));

    const asciiResized = asciiSim.resize(cssW, cssH, dpr);
    if (asciiResized) {
      asciiTexAllocated = false;
    }

    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    canvas.width = width;
    canvas.height = height;

    fboWidth = Math.max(2, Math.round(width * 0.75));
    fboHeight = Math.max(2, Math.round(height * 0.75));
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

  let simTime = 1.85;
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

  const cLeft = hexToRgb(preset.colorLeft);
  const cMid = hexToRgb(preset.colorMid);
  const cAccent = hexToRgb(preset.colorAccent);
  const cHighlight = hexToRgb(preset.colorHighlight);
  const cRight = hexToRgb(preset.rightReturnColor);
  const cCrevice = hexToRgb(preset.creviceTint);

  function renderFrame() {
    resize();
    uploadAsciiTexture();

    const aspect = width / Math.max(1, height);
    const targetFlutes = Math.max(11, cssW / preset.fluteWidthPx);
    const freq = targetFlutes / Math.max(aspect, 1.0);
    const pulseVal = interaction.pulseActive ? interaction.pulse : 0;

    // Pass 1 -> FBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fboWidth, fboHeight);
    gl.useProgram(progPass1);
    gl.uniform1f(u1.u_time, simTime);
    gl.uniform1f(u1.u_aspect, aspect);
    gl.uniform1f(u1.u_phaseOffset, preset.phaseOffset);
    gl.uniform3fv(u1.u_colorLeft, cLeft);
    gl.uniform3fv(u1.u_colorMid, cMid);
    gl.uniform3fv(u1.u_colorAccent, cAccent);
    gl.uniform3fv(u1.u_colorHighlight, cHighlight);
    gl.uniform3fv(u1.u_rightReturnColor, cRight);
    gl.uniform3fv(u1.u_creviceTint, cCrevice);
    gl.uniform1f(u1.u_washCenter, preset.washCenter);
    gl.uniform1f(u1.u_washWidth, preset.washWidth);
    gl.uniform1f(u1.u_washStrength, preset.washStrength);
    gl.uniform1f(u1.u_topAccentStrength, preset.topAccentStrength);
    gl.uniform2f(u1.u_pointer, interaction.x, interaction.y);
    gl.uniform1f(u1.u_pointerEnergy, interaction.energy);
    gl.uniform2f(u1.u_pointerVel, interaction.vx, interaction.vy);
    gl.uniform1f(u1.u_pulse, pulseVal);
    gl.uniform2f(u1.u_pulseOrigin, interaction.pulseOriginX, interaction.pulseOriginY);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Pass 2 -> Screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(progPass2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(u2.u_backdropTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, asciiTex);
    gl.uniform1i(u2.u_asciiWaterTex, 1);
    gl.uniform1f(u2.u_aspect, aspect);
    gl.uniform1f(u2.u_angle, (preset.angleDeg * Math.PI) / 180);
    gl.uniform1f(u2.u_freq, freq);
    gl.uniform1f(u2.u_curvature, state.curvature);
    gl.uniform1f(u2.u_phaseOffset, preset.phaseOffset);
    gl.uniform1f(u2.u_refraction, preset.refraction);
    gl.uniform1f(u2.u_frost, preset.frost);
    gl.uniform1f(u2.u_bottomFade, preset.bottomFade);
    gl.uniform3fv(u2.u_colorAccent, cAccent);
    gl.uniform3fv(u2.u_colorHighlight, cHighlight);
    gl.uniform3fv(u2.u_creviceTint, cCrevice);
    gl.uniform1f(u2.u_washCenter, preset.washCenter);
    gl.uniform1f(u2.u_washWidth, preset.washWidth);
    gl.uniform1f(u2.u_washStrength, preset.washStrength);
    gl.uniform2f(u2.u_pointer, interaction.x, interaction.y);
    gl.uniform1f(u2.u_pointerEnergy, interaction.energy);
    gl.uniform2f(u2.u_pointerVel, interaction.vx, interaction.vy);
    gl.uniform1f(u2.u_pulse, pulseVal);
    gl.uniform2f(u2.u_pulseOrigin, interaction.pulseOriginX, interaction.pulseOriginY);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);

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
    simTime += dt * 0.48;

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
        asciiSim.injectPointerWake(nx, vxNorm, 0.35, 0.94);
        interaction.lastWakeX = nx;
        interaction.lastWakeAt = now;
      }
    } else if (rawNy > 1.06 && rawNy <= 2.15) {
      const prox = Math.max(0, 1 - (rawNy - 1.06) / 1.09);
      interaction.targetX = nx;
      interaction.targetY = 0.08;
      interaction.targetEnergy = prox * 0.44;
      const dtWake = Math.max(0.016, (now - interaction.lastWakeAt) / 1000);
      const dxNorm = interaction.lastWakeX !== null ? nx - interaction.lastWakeX : 0;
      if (Math.abs(dxNorm) > 0.008) {
        asciiSim.injectPointerWake(nx, clamp(dxNorm / dtWake, -2.0, 2.0), 0.14, prox * 0.38);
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
