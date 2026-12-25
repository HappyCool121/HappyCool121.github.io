/**
 * Single-Lease Two-Pass WebGL2 Optical Fluted Glass Engine
 * Adapted directly from HappyCool121/Fluted-Glass-Shader-Showcase GLSL shaders
 * with zero runtime dependencies.
 *
 * Invariants:
 *  - Strict single-lease WebGL2 context (never creates > 1 active WebGL2 context).
 *  - Pauses requestAnimationFrame when offscreen, document.hidden, or reduced-motion.
 *  - Renders a single crisp static frame under reduced-motion, with CSS gradient fallback.
 */

export const FLUTED_PRESETS = Object.freeze({
  cobalt_glacier: {
    id: 'cobalt_glacier',
    name: 'Cobalt Glacier',
    subtitle: 'Deep Cobalt · Cerulean · Frost Blue',
    patternIndex: 3, // Chromatic Dunes
    glassPattern: 's_curve',
    colorLeft: '#4C74F8',
    colorMid: '#38B2F6',
    colorAccent: '#B8ECFF',
    colorHighlight: '#F7FCFF',
    rightReturnColor: '#5684FA',
    creviceTint: '#4B6CD4',
    washCenter: 0.58,
    washWidth: 0.13,
    washStrength: 0.62,
    topAccentStrength: 0.44,
    phaseOffset: 0.19,
    fluteCount: 13,
    curvature: 0.22,
    angleDeg: 18,
    refraction: 1.75,
    frost: 0.85,
    fallbackGradient:
      'linear-gradient(118deg, #4C74F8 0%, #38B2F6 44%, #B8ECFF 72%, #5684FA 100%)',
  },
  cyber_violet: {
    id: 'cyber_violet',
    name: 'Cyber Violet',
    subtitle: 'Electric Violet · Periwinkle · Ice Cyan',
    patternIndex: 0, // Silk Waves
    glassPattern: 'c_curve',
    colorLeft: '#7B64FA',
    colorMid: '#7D74FF',
    colorAccent: '#A6EEFF',
    colorHighlight: '#FAFEFF',
    rightReturnColor: '#7664FA',
    creviceTint: '#6B60DF',
    washCenter: 0.56,
    washWidth: 0.13,
    washStrength: 0.62,
    topAccentStrength: 0.72,
    phaseOffset: 0.24,
    fluteCount: 12,
    curvature: 0.21,
    angleDeg: 26.5,
    refraction: 1.65,
    frost: 0.95,
    fallbackGradient:
      'linear-gradient(122deg, #7B64FA 0%, #7D74FF 42%, #A6EEFF 74%, #7664FA 100%)',
  },
  rose_pearl: {
    id: 'rose_pearl',
    name: 'Rose Pearl',
    subtitle: 'Periwinkle · Rose Pink · Blush Lilac',
    patternIndex: 1, // Aurora Mesh
    glassPattern: 's_curve',
    colorLeft: '#9A88FA',
    colorMid: '#F46FA4',
    colorAccent: '#F6D2EC',
    colorHighlight: '#FFF9FC',
    rightReturnColor: '#F374A8',
    creviceTint: '#C872AC',
    washCenter: 0.62,
    washWidth: 0.12,
    washStrength: 0.63,
    topAccentStrength: 0.30,
    phaseOffset: 0.14,
    fluteCount: 11,
    curvature: 0.24,
    angleDeg: 14,
    refraction: 1.78,
    frost: 0.95,
    fallbackGradient:
      'linear-gradient(120deg, #9A88FA 0%, #F46FA4 48%, #F6D2EC 78%, #F374A8 100%)',
  },
  solar_prism: {
    id: 'solar_prism',
    name: 'Solar Prism',
    subtitle: 'Warm Gold · Coral · Apricot',
    patternIndex: 2, // Radial Bloom
    glassPattern: 'c_curve',
    colorLeft: '#FAD04E',
    colorMid: '#EA5B6A',
    colorAccent: '#FFD28A',
    colorHighlight: '#FFFDF8',
    rightReturnColor: '#F27F6C',
    creviceTint: '#D86A48',
    washCenter: 0.61,
    washWidth: 0.12,
    washStrength: 0.65,
    topAccentStrength: 0.28,
    phaseOffset: 0.30,
    fluteCount: 12,
    curvature: 0.19,
    angleDeg: 22,
    refraction: 1.85,
    frost: 0.80,
    fallbackGradient:
      'linear-gradient(118deg, #FAD04E 0%, #EA5B6A 48%, #FFD28A 78%, #F27F6C 100%)',
  },
});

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

// PASS 1: Continuous animated pastel studio wave canvas
const PASS1_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float u_time;
uniform float u_aspect;
uniform float u_phaseOffset;
uniform float u_pattern;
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

${NOISE_GLSL}

vec3 samplePalette3(float t) {
  float s = fract(t) * 3.0;
  if (s < 1.0) return mix(u_colorLeft, u_colorMid, smoothstep(0.05, 0.95, s));
  if (s < 2.0) return mix(u_colorMid, u_colorAccent, smoothstep(0.05, 0.95, s - 1.0));
  return mix(u_colorAccent, u_colorLeft, smoothstep(0.05, 0.95, s - 2.0));
}

vec3 patternSilkWaves(vec2 p, vec2 uv, float t, vec3 deepLeft, vec3 deepMid) {
  vec2 flowA = vec2(p.x * 0.58, p.y * 0.92) + vec2(-0.16, 0.07) * t;
  float n1 = snoise(flowA + vec2(u_phaseOffset * 6.0, 0.0));
  float n2 = snoise(flowA * 1.65 + vec2(n1 * 0.72 + 3.4, -n1 * 0.58) + vec2(0.0, -0.11) * t);

  float xDiag = uv.x - (uv.y - 0.5) * 0.24 + n1 * 0.085 + 0.03 * sin(t * 0.28 + uv.y * 2.5);
  vec3 col = u_colorLeft;
  col = mix(col, u_colorAccent, smoothstep(0.10, 0.46, xDiag + (uv.y - 0.35) * 0.20) * 0.42);

  float midBand = clamp(exp(-pow((xDiag - 0.30) / 0.24, 2.0)) * (0.48 + 0.62 * smoothstep(-0.15, 0.76, uv.y + n2 * 0.18)), 0.0, 1.0);
  col = mix(col, u_colorMid, midBand * 0.92);

  float topGlow = smoothstep(0.30, 1.02, uv.y + n2 * 0.12) * smoothstep(0.72, 0.0, abs(uv.x - 0.36));
  col = mix(col, u_colorAccent, topGlow * u_topAccentStrength);

  float rightBand = clamp(exp(-pow((xDiag - 0.86) / 0.22, 2.0)) * (0.46 + 0.66 * smoothstep(-0.12, 0.78, uv.y + n1 * 0.16)), 0.0, 1.0);
  col = mix(col, u_rightReturnColor, rightBand * 0.92);

  float w1 = sin((p.x * 2.85 + p.y * 1.95) + n1 * 1.55 - t * 0.68);
  float w2 = sin((p.x * 1.75 - p.y * 3.45) + n2 * 1.35 - t * 0.46);
  vec3 troughHue = mix(col * 0.76 + u_creviceTint * 0.24, mix(deepLeft, deepMid, smoothstep(0.18, 0.68, xDiag)), 0.45);
  col = mix(col, troughHue, smoothstep(-0.05, 0.92, -w1) * 0.44);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.38), smoothstep(0.36, 0.96, w1) * 0.42);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.26), smoothstep(0.45, 0.98, w2) * 0.28);

  float ribbonY = p.y * 2.25 + (0.42 * sin(p.x * 1.55 - t * 0.52) + n1 * 0.48);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.30), exp(-pow((ribbonY - 0.15) / 0.16, 2.0)) * 0.32);

  float washDist = (xDiag - u_washCenter) / u_washWidth;
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.28), exp(-washDist * washDist) * u_washStrength * 0.32);
  return col;
}

vec3 patternAuroraMesh(vec2 p, vec2 uv, float t, vec3 deepLeft, vec3 deepMid) {
  float ph = u_phaseOffset * 6.2831;
  vec2 warp = vec2(
    snoise(p * 0.72 + vec2(ph, 1.7) + vec2(0.34, 0.0) * t),
    snoise(p * 0.72 + vec2(4.3, ph - 2.1) + vec2(-0.28, 0.0) * t)
  ) * 0.36;
  vec2 q = p + warp;

  vec2 c0 = vec2(-0.85 + 0.65 * sin(t * 0.62 + ph), 0.18 + 0.34 * cos(t * 0.74 + ph));
  vec2 c1 = vec2(0.0 + 0.62 * sin(t * 0.71 + ph + 1.55), -0.18 + 0.34 * cos(t * 0.85 + ph + 1.25));
  vec2 c2 = vec2(0.85 + 0.62 * sin(t * 0.80 + ph + 3.10), 0.18 + 0.34 * cos(t * 0.96 + ph + 2.50));
  vec2 cG = vec2(-0.22 + 0.72 * sin(t * 0.54 + 3.1), -0.18 + 0.28 * cos(t * 0.66));

  float w0 = exp(-dot(q - c0, q - c0) * 2.15);
  float w1 = exp(-dot(q - c1, q - c1) * 2.15);
  float w2 = exp(-dot(q - c2, q - c2) * 2.15);
  float wG = exp(-dot(q - cG, q - cG) * 2.10) * 0.65;

  vec3 col = (u_colorLeft * w0 + u_colorMid * w1 + u_colorAccent * w2 + mix(deepLeft, deepMid, 0.55) * wG) / max(0.001, w0 + w1 + w2 + wG);
  float curtain = 0.5 + 0.5 * sin(q.x * 2.3 + q.y * 1.4 - t * 1.1 + ph);
  col = mix(col, mix(deepLeft, deepMid, uv.x), smoothstep(0.42, 0.04, curtain) * 0.28);
  vec2 cGlow = vec2(0.10 + 0.75 * sin(t * 0.58 + 0.6), 0.08 + 0.28 * cos(t * 0.72));
  float mist = exp(-dot((q - cGlow) * vec2(0.95, 1.45), (q - cGlow) * vec2(0.95, 1.45)) * 2.0);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.22), clamp((mist * 0.72 + smoothstep(0.58, 0.98, curtain) * 0.45) * 0.52, 0.0, 0.85));
  return col;
}

vec3 patternRadialBloom(vec2 p, vec2 uv, float t, vec3 deepLeft, vec3 deepMid) {
  float ph = u_phaseOffset * 6.2831;
  vec2 cA = vec2(-0.46 + 0.36 * sin(t * 0.68 + ph), 0.08 + 0.22 * cos(t * 0.82 + ph));
  vec2 cB = vec2(0.48 + 0.34 * cos(t * 0.60 + ph * 1.4), -0.08 + 0.22 * sin(t * 0.76 + 1.6));
  float nWarp = snoise(p * 1.15 + vec2(0.24, -0.18) * t) * 0.12;
  float dA = length((p - cA) * vec2(0.86, 1.18)) + nWarp;
  float dB = length((p - cB) * vec2(0.86, 1.18)) - nWarp * 0.8;
  float ringA = 0.5 + 0.5 * sin(dA * 8.2 - t * 1.45);
  float ringB = 0.5 + 0.5 * sin(dB * 7.2 - t * 1.25 + 1.5);
  float haloA = exp(-dA * dA * 1.85);
  float haloB = exp(-dB * dB * 1.75);
  vec3 bloomA = samplePalette3(dA * 0.72 - t * 0.22);
  vec3 bloomB = samplePalette3(dB * 0.66 - t * 0.19 + 0.38);
  vec3 col = mix(bloomA, bloomB, clamp(haloB / max(0.001, haloA + haloB), 0.15, 0.85));
  col = mix(col, mix(col * 0.74 + u_creviceTint * 0.26, mix(deepLeft, deepMid, 0.55), 0.45), smoothstep(0.48, 0.05, ringA * 0.6 + ringB * 0.4) * 0.44);
  float core = exp(-dA * dA * 4.5) * 0.65 + exp(-dB * dB * 4.2) * 0.72;
  float peak = max(smoothstep(0.55, 0.98, ringA) * (0.5 + 0.5 * haloA), smoothstep(0.55, 0.98, ringB) * (0.5 + 0.5 * haloB));
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.20), clamp((peak * 0.62 + core * 0.55) * 0.72, 0.0, 0.86));
  return col;
}

vec3 patternChromaticDunes(vec2 p, vec2 uv, float t, vec3 deepLeft, vec3 deepMid) {
  float ph = u_phaseOffset * 6.2831;
  vec3 col = mix(u_colorLeft, deepLeft, (0.5 + 0.5 * sin(p.x * 1.4 - t * 0.55 + ph)) * 0.22);
  vec3 layers[3];
  layers[0] = u_colorMid;
  layers[1] = u_colorAccent;
  layers[2] = u_rightReturnColor;

  for (int i = 0; i < 3; i++) {
    float fi = float(i + 1);
    float baseH = 0.84 - fi * 0.23;
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float drift = t * (0.56 + 0.16 * fi) * dir;
    float wave = (0.16 * sin(p.x * 1.9 + drift + fi * 1.7 + ph) + 0.08 * snoise(vec2(p.x * 1.1 + drift * 0.4, fi * 2.1))) * 1.25;
    float dist = (baseH + wave) - uv.y;
    float mask = smoothstep(-0.048, 0.048, dist);
    vec3 lc = layers[i];
    vec3 shaded = mix(lc, mix(lc * 0.76 + u_creviceTint * 0.24, deepMid, 0.42), clamp(dist * 1.6, 0.0, 0.56));
    col = mix(col, shaded, mask);
    float ridge = exp(-pow(dist / 0.036, 2.0));
    col = mix(col, mix(u_colorHighlight, lc, 0.18), clamp(ridge * 0.64, 0.0, 0.82));
  }
  return col;
}

void main() {
  float waveAspect = max(u_aspect, 1.35);
  vec2 p = (vUv - 0.5) * vec2(waveAspect, 1.0);
  vec3 deepLeft = mix(u_colorLeft, u_creviceTint, 0.42);
  vec3 deepMid = mix(u_colorMid, u_creviceTint, 0.48);

  vec3 col;
  if (u_pattern < 0.5) {
    col = patternSilkWaves(p, vUv, u_time, deepLeft, deepMid);
  } else if (u_pattern < 1.5) {
    col = patternAuroraMesh(p, vUv, u_time, deepLeft, deepMid);
  } else if (u_pattern < 2.5) {
    col = patternRadialBloom(p, vUv, u_time, deepLeft, deepMid);
  } else {
    col = patternChromaticDunes(p, vUv, u_time, deepLeft, deepMid);
  }

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);
  fragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}
`;

// PASS 2: Fixed curved fluted glass refraction overlay (S-Curve & C-Curve)
const PASS2_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D u_backdropTex;
uniform float u_aspect;
uniform float u_angle;
uniform float u_freq;
uniform float u_curvature;
uniform float u_phaseOffset;
uniform float u_glassPattern; // 0 = C-Curve, 1 = S-Curve
uniform float u_refraction;
uniform float u_frost;
uniform vec3 u_colorAccent;
uniform vec3 u_colorHighlight;
uniform vec3 u_creviceTint;
uniform float u_washCenter;
uniform float u_washWidth;
uniform float u_washStrength;

${NOISE_GLSL}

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
  return c0 * 0.48 + blur * 0.52;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(u_aspect, 1.0);
  float ct = cos(u_angle);
  float st = sin(u_angle);
  vec2 baseU = vec2(ct, st);
  vec2 baseV = vec2(-st, ct);

  float u = dot(p, baseU);
  float v = dot(p, baseV);
  vec2 axisU = baseU;
  vec2 axisV = baseV;

  float phase;
  if (u_glassPattern < 0.5) {
    // C-Curve arched architectural flutes
    float leftWeight = smoothstep(1.30, -1.65, p.x);
    float bow = (u_curvature * p.y * p.y + 0.026 * sin(v * 2.1 + 0.25)) * (0.34 + 0.66 * leftWeight);
    phase = (u + bow) * u_freq + u_phaseOffset;
  } else {
    // S-Curve serpentine S-wave flutes
    float sFreq = 2.6;
    float sAmp = max(0.02, u_curvature * 1.35);
    float waveOffset = sAmp * sin(v * sFreq + 0.35);
    float slope = sAmp * sFreq * cos(v * sFreq + 0.35);
    phase = (u + waveOffset) * u_freq + u_phaseOffset;
    axisU = normalize(baseU + slope * baseV);
    axisV = vec2(-axisU.y, axisU.x);
  }

  float fluteId = floor(phase);
  float t = fract(phase);
  float fw = max(fwidth(phase), 0.0018);

  // Reeded convex cylindrical optical profile
  float leftSeam = smoothstep(0.0, max(0.036, fw * 2.0), t);
  float rightEdge = smoothstep(1.0, 1.0 - max(0.020, fw * 1.6), t);
  float seam = leftSeam * rightEdge;
  float edgeShadow = smoothstep(0.0, 0.10, t) * smoothstep(1.0, 0.93, t);

  float s = pow(clamp(t, 0.0001, 1.0), 0.72);
  float nx = mix(-0.88, 0.96, s);
  float bevelL = 1.0 - smoothstep(0.0, 0.17, t);
  float bevelR = smoothstep(0.79, 1.0, t);
  nx = mix(nx, -0.992, bevelL * 0.58);
  nx = mix(nx, 0.994, bevelR * 0.48);
  float nxFlute = clamp(nx * 1.06, -0.994, 0.995);
  float nyFlute = 0.062 * sin(v * 2.2 + fluteId * 0.95);
  float nzFlute = sqrt(max(0.035, 1.0 - min(0.965, nxFlute * nxFlute * 0.84 + nyFlute * nyFlute)));

  vec2 nScreenXY = nxFlute * axisU + nyFlute * axisV;
  vec3 N = normalize(vec3(nxFlute, nyFlute, nzFlute));
  vec3 Nscreen = normalize(vec3(nScreenXY, nzFlute));

  // Physical Snell's law RGB refraction & chromatic dispersion
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float dispSpread = 0.068 * min(u_refraction, 2.8);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.12, 1.47 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);
  vec3 refrB = refract(incident, Nscreen, 1.0 / (1.57 + dispSpread));

  float bevelLensAmp = 1.0 + 1.52 * (bevelL + bevelR);
  float opticalThickness = 0.21 * u_refraction * bevelLensAmp;
  vec2 aspectScale = vec2(1.0 / u_aspect, 1.0);

  vec2 uvR = vUv + refrR.xy * opticalThickness * aspectScale;
  vec2 uvG = vUv + refrG.xy * opticalThickness * aspectScale;
  vec2 uvB = vUv + refrB.xy * opticalThickness * aspectScale;

  vec2 tangentStep = axisV * (0.0082 * clamp(u_refraction, 0.25, 2.2) * u_frost) * aspectScale;
  vec3 refractedCol = sampleRefracted(uvR, uvG, uvB, tangentStep);

  // Chromatic bevel shimmer + internal lens caustics
  float edgeDispMask = clamp(bevelL * 0.95 + bevelR * 0.85, 0.0, 1.0);
  vec3 prismTint = vec3(
    0.5 + 0.5 * sin(t * 6.2831 + 0.3 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 2.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 4.5 + fluteId * 0.7)
  );
  refractedCol = mix(refractedCol, mix(u_colorHighlight, prismTint, 0.38), edgeDispMask * 0.16 * min(u_refraction, 2.0));

  float causticPrimary = exp(-pow((t - 0.24) / 0.10, 2.0));
  float causticSecondary = exp(-pow((t - 0.78) / 0.06, 2.0));
  float causticEnergy = clamp((causticPrimary * 0.16 + causticSecondary * 0.10) * clamp(u_refraction, 0.0, 2.2) * 1.15 * seam, 0.0, 0.72);
  refractedCol = mix(refractedCol, u_colorHighlight, causticEnergy);

  // Schlick Fresnel + studio softbox clearcoat reflections
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.48, 0.36, 0.80));
  vec3 H = normalize(L + V);
  vec3 L2 = normalize(vec3(0.62, -0.28, 0.73));
  vec3 H2 = normalize(L2 + V);

  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float NdotH2 = clamp(dot(N, H2), 0.0, 1.0);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.2);

  float spec = pow(NdotH, 9.5) * 0.28 + pow(NdotH, 40.0) * 0.68 + pow(NdotH2, 30.0) * 0.28 * min(u_refraction, 1.8);
  float shoulder = smoothstep(0.02, 0.10, t) * smoothstep(0.28, 0.09, t) * 0.26;
  float reflectionAmt = clamp(((spec + shoulder) * (0.28 + 0.72 * seam) + fresnel * 0.32 * min(u_refraction, 1.8) * seam) * 1.12, 0.0, 1.0);

  vec3 litCol = mix(refractedCol, u_colorHighlight, reflectionAmt * 0.74);

  // Overhead right-center studio wash
  float xDiagWash = vUv.x - (vUv.y - 0.5) * 0.22;
  float washDist = (xDiagWash - u_washCenter) / u_washWidth;
  float wash = exp(-washDist * washDist);
  litCol = mix(litCol, mix(u_colorHighlight, u_colorAccent, 0.26), wash * u_washStrength * 0.34);

  // Pastel-tinted spline join thickness + crisp edge specular catch
  vec3 glassEdgeTint = mix(refractedCol * 0.70 + u_creviceTint * 0.30, u_creviceTint, 0.42);
  vec3 washAwareEdge = mix(glassEdgeTint, mix(u_creviceTint, u_colorHighlight, 0.60), wash * 0.56);
  float seamMix = mix(0.42, 1.0, seam);
  float aoMix = mix(0.80, 1.0, edgeShadow);
  litCol = mix(washAwareEdge, litCol, seamMix * aoMix);

  float glassEdgeCatch = exp(-pow((t - 0.062) / 0.017, 2.0)) * clamp(u_refraction, 0.25, 2.0);
  litCol = mix(litCol, u_colorHighlight, clamp(glassEdgeCatch * 0.54, 0.0, 0.90));

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0);
  fragColor = vec4(clamp(litCol + dither, 0.0, 1.0), 1.0);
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

// Module-level single-lease registry (guarantees <= 1 WebGL2 context globally)
let activeLease = null;

export function mountSingleLeaseFlutedGlass(canvas, stageEl, initialPresetId = 'cobalt_glacier') {
  if (!canvas || !stageEl) return null;

  if (activeLease) {
    activeLease.destroy();
    activeLease = null;
  }

  let currentPreset = FLUTED_PRESETS[initialPresetId] || FLUTED_PRESETS.cobalt_glacier;
  let state = {
    presetId: currentPreset.id,
    glassPattern: currentPreset.glassPattern,
    fluteCount: currentPreset.fluteCount,
    curvature: currentPreset.curvature,
    motionPaused: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    inViewport: true,
    pageVisible: !document.hidden,
  };

  function applyFallbackGradient() {
    stageEl.style.setProperty('--fluted-fallback', currentPreset.fallbackGradient);
  }
  applyFallbackGradient();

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

  // Expose telemetry for automated verification
  const telemetry = {
    activeContexts: gl ? 1 : 0,
    webglReady: Boolean(gl),
    paused: false,
    presetId: state.presetId,
    glassPattern: state.glassPattern,
    fluteCount: state.fluteCount,
    curvature: state.curvature,
  };
  window.__flutedGlassState = telemetry;

  if (!gl) {
    canvas.dataset.fallback = 'css';
    return {
      setPreset(id) {
        if (!FLUTED_PRESETS[id]) return currentPreset;
        currentPreset = FLUTED_PRESETS[id];
        state.presetId = id;
        state.glassPattern = currentPreset.glassPattern;
        state.fluteCount = currentPreset.fluteCount;
        state.curvature = currentPreset.curvature;
        telemetry.presetId = id;
        telemetry.glassPattern = state.glassPattern;
        telemetry.fluteCount = state.fluteCount;
        telemetry.curvature = state.curvature;
        applyFallbackGradient();
        return currentPreset;
      },
      setGlassPattern(pattern) {
        state.glassPattern = pattern === 'c_curve' ? 'c_curve' : 's_curve';
        telemetry.glassPattern = state.glassPattern;
      },
      setFluteCount(val) {
        state.fluteCount = Number(val);
        telemetry.fluteCount = state.fluteCount;
      },
      setCurvature(val) {
        state.curvature = Number(val);
        telemetry.curvature = state.curvature;
      },
      setMotionPaused(paused) {
        state.motionPaused = Boolean(paused);
        telemetry.paused = state.motionPaused || state.reducedMotion;
      },
      getState: () => ({ ...state, preset: currentPreset }),
      destroy() {},
    };
  }

  let progPass1;
  let progPass2;
  try {
    progPass1 = createProgram(gl, VERT_SRC, PASS1_FRAG_SRC);
    progPass2 = createProgram(gl, VERT_SRC, PASS2_FRAG_SRC);
  } catch {
    canvas.dataset.fallback = 'css';
    telemetry.activeContexts = 0;
    telemetry.webglReady = false;
    return null;
  }

  // Fullscreen quad VAO
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const posLoc1 = gl.getAttribLocation(progPass1, 'a_pos');
  gl.enableVertexAttribArray(posLoc1);
  gl.vertexAttribPointer(posLoc1, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // Offscreen FBO + Texture for Pass 1
  const fbo = gl.createFramebuffer();
  const fboTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, fboTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u1 = Object.fromEntries(
    [
      'u_time',
      'u_aspect',
      'u_phaseOffset',
      'u_pattern',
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
    ].map((k) => [k, gl.getUniformLocation(progPass1, k)]),
  );

  const u2 = Object.fromEntries(
    [
      'u_backdropTex',
      'u_aspect',
      'u_angle',
      'u_freq',
      'u_curvature',
      'u_phaseOffset',
      'u_glassPattern',
      'u_refraction',
      'u_frost',
      'u_colorAccent',
      'u_colorHighlight',
      'u_creviceTint',
      'u_washCenter',
      'u_washWidth',
      'u_washStrength',
    ].map((k) => [k, gl.getUniformLocation(progPass2, k)]),
  );

  let width = 1;
  let height = 1;
  let fboWidth = 1;
  let fboHeight = 1;

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.max(2, Math.round(rect.width * dpr));
    const nextH = Math.max(2, Math.round(rect.height * dpr));
    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    canvas.width = width;
    canvas.height = height;

    // Pass 1 renders smoothly at 0.75x resolution into FBO for silky 60fps refraction
    fboWidth = Math.max(2, Math.round(width * 0.75));
    fboHeight = Math.max(2, Math.round(height * 0.75));
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fboWidth, fboHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  let simTime = 1.65; // Start on an expressive luminous crest
  let lastNow = performance.now();
  let rafId = 0;

  function renderFrame() {
    resize();
    const aspect = width / Math.max(1, height);
    const cLeft = hexToRgb(currentPreset.colorLeft);
    const cMid = hexToRgb(currentPreset.colorMid);
    const cAccent = hexToRgb(currentPreset.colorAccent);
    const cHighlight = hexToRgb(currentPreset.colorHighlight);
    const cRight = hexToRgb(currentPreset.rightReturnColor);
    const cCrevice = hexToRgb(currentPreset.creviceTint);

    // Pass 1 -> FBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fboWidth, fboHeight);
    gl.useProgram(progPass1);
    gl.uniform1f(u1.u_time, simTime);
    gl.uniform1f(u1.u_aspect, aspect);
    gl.uniform1f(u1.u_phaseOffset, currentPreset.phaseOffset);
    gl.uniform1f(u1.u_pattern, currentPreset.patternIndex);
    gl.uniform3fv(u1.u_colorLeft, cLeft);
    gl.uniform3fv(u1.u_colorMid, cMid);
    gl.uniform3fv(u1.u_colorAccent, cAccent);
    gl.uniform3fv(u1.u_colorHighlight, cHighlight);
    gl.uniform3fv(u1.u_rightReturnColor, cRight);
    gl.uniform3fv(u1.u_creviceTint, cCrevice);
    gl.uniform1f(u1.u_washCenter, currentPreset.washCenter);
    gl.uniform1f(u1.u_washWidth, currentPreset.washWidth);
    gl.uniform1f(u1.u_washStrength, currentPreset.washStrength);
    gl.uniform1f(u1.u_topAccentStrength, currentPreset.topAccentStrength);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Pass 2 -> Screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(progPass2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(u2.u_backdropTex, 0);
    gl.uniform1f(u2.u_aspect, aspect);
    gl.uniform1f(u2.u_angle, (currentPreset.angleDeg * Math.PI) / 180);
    gl.uniform1f(u2.u_freq, state.fluteCount / Math.max(aspect, 1.35) * 1.15);
    gl.uniform1f(u2.u_curvature, state.curvature);
    gl.uniform1f(u2.u_phaseOffset, currentPreset.phaseOffset);
    gl.uniform1f(u2.u_glassPattern, state.glassPattern === 'c_curve' ? 0.0 : 1.0);
    gl.uniform1f(u2.u_refraction, currentPreset.refraction);
    gl.uniform1f(u2.u_frost, currentPreset.frost);
    gl.uniform3fv(u2.u_colorAccent, cAccent);
    gl.uniform3fv(u2.u_colorHighlight, cHighlight);
    gl.uniform3fv(u2.u_creviceTint, cCrevice);
    gl.uniform1f(u2.u_washCenter, currentPreset.washCenter);
    gl.uniform1f(u2.u_washWidth, currentPreset.washWidth);
    gl.uniform1f(u2.u_washStrength, currentPreset.washStrength);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  function shouldAnimate() {
    return !state.motionPaused && !state.reducedMotion && state.inViewport && state.pageVisible;
  }

  function tick(now) {
    rafId = 0;
    if (!shouldAnimate()) {
      telemetry.paused = true;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    simTime += dt * 0.55;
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

  const ro = new ResizeObserver(() => {
    renderFrame();
  });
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
    syncLoop(true);
  };
  mq.addEventListener('change', onReducedMotion);

  // Initial crisp render immediately (also covers reduced-motion static display)
  renderFrame();
  syncLoop(false);

  const api = {
    setPreset(id) {
      if (!FLUTED_PRESETS[id]) return currentPreset;
      currentPreset = FLUTED_PRESETS[id];
      state.presetId = id;
      state.glassPattern = currentPreset.glassPattern;
      state.fluteCount = currentPreset.fluteCount;
      state.curvature = currentPreset.curvature;
      telemetry.presetId = id;
      telemetry.glassPattern = state.glassPattern;
      telemetry.fluteCount = state.fluteCount;
      telemetry.curvature = state.curvature;
      applyFallbackGradient();
      renderFrame();
      return currentPreset;
    },
    setGlassPattern(pattern) {
      state.glassPattern = pattern === 'c_curve' ? 'c_curve' : 's_curve';
      telemetry.glassPattern = state.glassPattern;
      renderFrame();
    },
    setFluteCount(val) {
      state.fluteCount = Math.max(6, Math.min(24, Number(val) || 12));
      telemetry.fluteCount = state.fluteCount;
      renderFrame();
    },
    setCurvature(val) {
      state.curvature = Math.max(0.04, Math.min(0.40, Number(val) || 0.20));
      telemetry.curvature = state.curvature;
      renderFrame();
    },
    setMotionPaused(paused) {
      state.motionPaused = Boolean(paused);
      syncLoop(true);
    },
    getState: () => ({ ...state, preset: currentPreset }),
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onReducedMotion);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(fboTex);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(progPass1);
      gl.deleteProgram(progPass2);
      telemetry.activeContexts = 0;
    },
  };

  activeLease = api;
  return api;
}
