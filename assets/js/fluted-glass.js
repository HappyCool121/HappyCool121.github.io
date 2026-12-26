/**
 * Single-Lease Two-Pass WebGL2 Optical Fluted Glass Engine
 * Adapted from HappyCool121/Fluted-Glass-Shader-Showcase GLSL shaders
 * with zero runtime dependencies.
 *
 * Tuned for the minimalist-v2 plain top Hero crown:
 *  - Quiet daylight silver-ice, pale mist, and whisper Klein-blue/cobalt refraction
 *    feathering seamlessly into pure #FFFFFF studio ground (zero scrims, zero selectors).
 *  - Strict single-lease WebGL2 context (<= 1 active WebGL2 context globally).
 *  - Pauses requestAnimationFrame when offscreen, document.hidden, or reduced-motion.
 *  - Bright CSS fluted fallback when WebGL2 is unavailable.
 */

export const FLUTED_PRESETS = Object.freeze({
  studio_mist: {
    id: 'studio_mist',
    name: 'Studio Mist',
    patternIndex: 0, // Silk Waves — tranquil horizontal daylight flow
    glassPattern: 's_curve',
    colorLeft: '#D4E0FF',
    colorMid: '#8EA6FF',
    colorAccent: '#ECF4FF',
    colorHighlight: '#FFFFFF',
    rightReturnColor: '#BACBFF',
    creviceTint: '#7A93D8',
    washCenter: 0.54,
    washWidth: 0.22,
    washStrength: 0.68,
    topAccentStrength: 0.56,
    phaseOffset: 0.18,
    fluteWidthPx: 44,
    curvature: 0.19,
    angleDeg: 7.5,
    refraction: 1.58,
    frost: 0.88,
    bottomFade: 0.34,
    fallbackGradient:
      'repeating-linear-gradient(96deg, rgba(255,255,255,0.62) 0px, rgba(255,255,255,0.62) 10px, rgba(142,166,255,0.14) 10px, rgba(142,166,255,0.14) 36px), linear-gradient(180deg, #D4E0FF 0%, #B8CBFF 42%, #ECF4FF 74%, #FFFFFF 100%)',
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

// PASS 1: Continuous quiet daylight wave canvas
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
  vec3 deepLeft = mix(u_colorLeft, u_creviceTint, 0.36);
  vec3 deepMid = mix(u_colorMid, u_creviceTint, 0.42);

  // Tactile pointer advection & click-pulse lateral wave behind the glass
  vec2 ptrDelta = (vUv - u_pointer) * vec2(waveAspect * 0.55, 1.0);
  float ptrField = exp(-dot(ptrDelta, ptrDelta) * 5.2) * u_pointerEnergy;
  vec2 velPush = clamp(u_pointerVel, vec2(-1.6), vec2(1.6)) * (0.14 * ptrField);

  float pulseActive = step(0.001, u_pulse) * step(u_pulse, 0.999);
  float pulseAmp = pulseActive * pow(max(0.0, 1.0 - u_pulse), 1.65);
  float pulseDist = abs(vUv.x - u_pulseOrigin.x);
  float pulseFront = u_pulse * 1.18;
  float pulseRing = exp(-pow((pulseDist - pulseFront) / 0.11, 2.0)) * pulseAmp;

  vec2 flowA = vec2(p.x * 0.48, p.y * 0.85) + vec2(-0.14, 0.05) * u_time - velPush;
  float n1 = snoise(flowA + vec2(u_phaseOffset * 6.0, 0.0));
  float n2 = snoise(flowA * 1.55 + vec2(n1 * 0.65 + 3.1, -n1 * 0.52) + vec2(0.0, -0.09) * u_time);

  float xDiag = vUv.x - (vUv.y - 0.5) * 0.16 + n1 * 0.08 + 0.03 * sin(u_time * 0.25 + vUv.y * 2.2)
    + ptrField * 0.045 * clamp(u_pointerVel.x, -1.0, 1.0)
    + pulseRing * 0.075 * sin((pulseDist - pulseFront) * 26.0);
  vec3 col = u_colorLeft;
  col = mix(col, u_colorAccent, smoothstep(0.08, 0.46, xDiag + (vUv.y - 0.35) * 0.18) * 0.50);

  float midBand = clamp(exp(-pow((xDiag - 0.34) / 0.24, 2.0)) * (0.50 + 0.56 * smoothstep(-0.15, 0.80, vUv.y + n2 * 0.16)), 0.0, 1.0);
  col = mix(col, u_colorMid, midBand * 0.86);

  float topGlow = smoothstep(0.24, 1.0, vUv.y + n2 * 0.12) * smoothstep(0.78, 0.0, abs(vUv.x - 0.44));
  col = mix(col, u_colorAccent, topGlow * u_topAccentStrength);

  float rightBand = clamp(exp(-pow((xDiag - 0.82) / 0.24, 2.0)) * (0.48 + 0.58 * smoothstep(-0.10, 0.78, vUv.y + n1 * 0.15)), 0.0, 1.0);
  col = mix(col, u_rightReturnColor, rightBand * 0.88);

  float w1 = sin((p.x * 2.4 + p.y * 1.6) + n1 * 1.4 - u_time * 0.58 + pulseRing * 2.2);
  float w2 = sin((p.x * 1.5 - p.y * 2.8) + n2 * 1.2 - u_time * 0.38);
  vec3 troughHue = mix(col * 0.82 + u_creviceTint * 0.18, mix(deepLeft, deepMid, smoothstep(0.18, 0.70, xDiag)), 0.36);
  col = mix(col, troughHue, smoothstep(-0.04, 0.90, -w1) * 0.36);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.34), smoothstep(0.32, 0.96, w1) * 0.46);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.24), smoothstep(0.42, 0.98, w2) * 0.30);

  float washDist = (xDiag - u_washCenter) / u_washWidth;
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.22), exp(-washDist * washDist) * u_washStrength * 0.42);

  // Subtle luminous Klein-blue & whisper-orchid optical bloom directly beneath fingertip / pulse
  vec3 tactileCobalt = vec3(0.48, 0.58, 1.0);
  vec3 tactileOrchid = vec3(0.92, 0.74, 0.99);
  col = mix(col, mix(tactileCobalt, u_colorHighlight, 0.38), ptrField * 0.34);
  col = mix(col, mix(tactileCobalt, tactileOrchid, 0.32), pulseRing * 0.44);

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);
  fragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}
`;

// PASS 2: Fixed curved S-curve fluted glass refraction with serene bottom feather into #FFFFFF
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

  float sFreq = 2.4;
  float sAmp = max(0.018, u_curvature * 1.15);
  float waveOffset = sAmp * sin(v * sFreq + 0.35);
  float slope = sAmp * sFreq * cos(v * sFreq + 0.35);
  float pointerPhaseWarp = ptrLocal * (0.32 * clamp(u_pointerVel.x * 0.55, -1.0, 1.0) - ptrDx * 2.4);
  float phase = (u + waveOffset) * u_freq + u_phaseOffset + pointerPhaseWarp + pulseWave * 0.32;
  vec2 axisU = normalize(baseU + slope * baseV);
  vec2 axisV = vec2(-axisU.y, axisU.x);

  float fluteId = floor(phase);
  float t = fract(phase);
  float fw = max(fwidth(phase), 0.0018);

  // Reeded convex cylindrical optical profile
  float leftSeam = smoothstep(0.0, max(0.036, fw * 2.0), t);
  float rightEdge = smoothstep(1.0, 1.0 - max(0.022, fw * 1.6), t);
  float seam = leftSeam * rightEdge;
  float edgeShadow = smoothstep(0.0, 0.10, t) * smoothstep(1.0, 0.92, t);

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

  // Snell's law RGB refraction & chromatic dispersion (amplified silkily near pointer & ripple)
  float localRefraction = u_refraction * (1.0 + ptrLocal * 0.32 + pulseEnv * 0.42);
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float dispSpread = 0.062 * min(localRefraction, 2.5) + (ptrLocal * 0.032 + pulseEnv * 0.048);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.12, 1.47 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);
  vec3 refrB = refract(incident, Nscreen, 1.0 / (1.57 + dispSpread));

  float bevelLensAmp = 1.0 + 1.45 * (bevelL + bevelR);
  float opticalThickness = 0.20 * localRefraction * bevelLensAmp;
  vec2 aspectScale = vec2(1.0 / max(u_aspect, 0.25), 1.0);

  vec2 uvR = vUv + refrR.xy * opticalThickness * aspectScale;
  vec2 uvG = vUv + refrG.xy * opticalThickness * aspectScale;
  vec2 uvB = vUv + refrB.xy * opticalThickness * aspectScale;

  vec2 tangentStep = axisV * (0.0082 * clamp(localRefraction, 0.25, 2.2) * u_frost) * aspectScale;
  vec3 refractedCol = sampleRefracted(uvR, uvG, uvB, tangentStep);

  // Subtle chromatic bevel shimmer + internal lens caustics
  float edgeDispMask = clamp(bevelL * 0.92 + bevelR * 0.82, 0.0, 1.0);
  vec3 prismTint = vec3(
    0.5 + 0.5 * sin(t * 6.2831 + 0.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 2.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 4.5 + fluteId * 0.7)
  );
  refractedCol = mix(
    refractedCol,
    mix(u_colorHighlight, prismTint, 0.28 + 0.22 * (ptrLocal + pulseEnv)),
    edgeDispMask * (0.14 + 0.24 * ptrLocal + 0.28 * pulseEnv) * min(localRefraction, 2.2)
  );

  float causticPrimary = exp(-pow((t - 0.24) / 0.10, 2.0));
  float causticSecondary = exp(-pow((t - 0.78) / 0.06, 2.0));
  float causticEnergy = clamp(
    (causticPrimary * 0.16 + causticSecondary * 0.09) * clamp(localRefraction, 0.0, 2.2) * 1.12 * seam
      + (ptrWide * 0.26 + pulseEnv * 0.34) * causticPrimary * seam,
    0.0,
    0.78
  );
  refractedCol = mix(refractedCol, u_colorHighlight, causticEnergy);

  // Schlick Fresnel + daylight softbox clearcoat reflections + gliding pointer prism highlight
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.48, 0.36, 0.80));
  vec3 H = normalize(L + V);
  vec3 L2 = normalize(vec3(0.62, -0.28, 0.73));
  vec3 H2 = normalize(L2 + V);
  vec3 Lp = normalize(vec3(clamp(-ptrDx * 3.8, -0.92, 0.92), clamp(-ptrDy * 1.6, -0.5, 0.5), 0.76));
  vec3 Hp = normalize(Lp + V);

  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float NdotH2 = clamp(dot(N, H2), 0.0, 1.0);
  float NdotHp = clamp(dot(N, Hp), 0.0, 1.0);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.2);

  float pointerSpec = (pow(NdotHp, 18.0) * 0.52 + pow(NdotHp, 56.0) * 0.75) * ptrWide;
  float rippleSpec = pow(NdotH, 16.0) * 0.65 * pulseEnv;
  float spec = pow(NdotH, 9.5) * 0.28 + pow(NdotH, 40.0) * 0.66 + pow(NdotH2, 30.0) * 0.24 * min(u_refraction, 1.8) + pointerSpec + rippleSpec;
  float shoulder = smoothstep(0.02, 0.10, t) * smoothstep(0.28, 0.09, t) * (0.26 + 0.22 * (ptrWide + pulseEnv));
  float reflectionAmt = clamp(((spec + shoulder) * (0.28 + 0.72 * seam) + fresnel * 0.30 * min(localRefraction, 1.8) * seam) * 1.10, 0.0, 1.0);

  vec3 litCol = mix(refractedCol, u_colorHighlight, reflectionAmt * 0.78);
  vec3 prismEdgeAccent = mix(vec3(0.133, 0.20, 1.0), vec3(0.851, 0.275, 0.937), smoothstep(0.15, 0.85, t));
  litCol = mix(litCol, mix(u_colorHighlight, prismEdgeAccent, 0.42), clamp((ptrLocal * 0.22 + pulseEnv * 0.34) * edgeDispMask * seam, 0.0, 0.45));

  // Soft studio wash + delicate flute crevice depth
  float xDiagWash = vUv.x - (vUv.y - 0.5) * 0.18;
  float washDist = (xDiagWash - u_washCenter) / u_washWidth;
  float wash = exp(-washDist * washDist);
  litCol = mix(litCol, mix(u_colorHighlight, u_colorAccent, 0.22), wash * u_washStrength * 0.38);

  vec3 glassEdgeTint = mix(refractedCol * 0.78 + u_creviceTint * 0.22, u_creviceTint, 0.26);
  vec3 washAwareEdge = mix(glassEdgeTint, mix(u_creviceTint, u_colorHighlight, 0.70), wash * 0.56);
  float seamMix = mix(0.56, 1.0, seam);
  float aoMix = mix(0.86, 1.0, edgeShadow);
  litCol = mix(washAwareEdge, litCol, seamMix * aoMix);

  float glassEdgeCatch = exp(-pow((t - 0.062) / 0.017, 2.0)) * clamp(u_refraction, 0.25, 2.0);
  litCol = mix(litCol, u_colorHighlight, clamp(glassEdgeCatch * 0.58, 0.0, 0.92));

  // Quiet bottom dissolve directly into pure #FFFFFF studio ground (zero hard seam)
  float bottomMask = smoothstep(0.0, max(0.001, u_bottomFade), vUv.y);
  litCol = mix(vec3(1.0), litCol, pow(bottomMask, 0.85));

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

export function mountSingleLeaseFlutedGlass(canvas, stageEl, initialPresetId = 'studio_mist') {
  if (!canvas || !stageEl) return null;

  if (activeLease) {
    activeLease.destroy();
    activeLease = null;
  }

  const preset = FLUTED_PRESETS[initialPresetId] || FLUTED_PRESETS.studio_mist;
  const state = {
    presetId: preset.id,
    glassPattern: preset.glassPattern,
    curvature: preset.curvature,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    inViewport: true,
    pageVisible: !document.hidden,
  };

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
  };
  window.__flutedGlassState = telemetry;

  function enableCssFallback() {
    canvas.dataset.fallback = 'css';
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
  let width = 1;
  let height = 1;
  let fboWidth = 1;
  let fboHeight = 1;

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = Math.max(1, rect.width);
    const nextW = Math.max(2, Math.round(rect.width * dpr));
    const nextH = Math.max(2, Math.round(rect.height * dpr));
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

  let simTime = 1.85;
  let lastNow = performance.now();
  let rafId = 0;

  // Tactile pointer & click-pulse uniforms (strictly 0 at rest)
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
  };

  const cLeft = hexToRgb(preset.colorLeft);
  const cMid = hexToRgb(preset.colorMid);
  const cAccent = hexToRgb(preset.colorAccent);
  const cHighlight = hexToRgb(preset.colorHighlight);
  const cRight = hexToRgb(preset.rightReturnColor);
  const cCrevice = hexToRgb(preset.creviceTint);

  function renderFrame() {
    resize();
    const aspect = width / Math.max(1, height);
    const targetFlutes = Math.max(9, cssW / preset.fluteWidthPx);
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
    simTime += dt * 0.42;

    // Smoothly track pointer position, velocity & tactile energy decay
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

    // Advance click-pulse lateral refraction ripple (~1.1s duration)
    if (interaction.pulseActive) {
      interaction.pulse += dt / 1.1;
      if (interaction.pulse >= 1) {
        interaction.pulse = 0;
        interaction.pulseActive = false;
      }
    }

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

  // Tactile pointer & click-pulse listeners on fluted band + upper Hero proximity
  const heroEl = stageEl.closest('#hero') || stageEl;

  function updatePointerFromEvent(e) {
    if (state.reducedMotion || !state.inViewport) return;
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const rawNy = (e.clientY - rect.top) / rect.height;
    if (rawNy >= 0 && rawNy <= 1.02) {
      interaction.targetX = nx;
      interaction.targetY = 1 - Math.max(0, Math.min(1, rawNy));
      interaction.targetEnergy = 1;
    } else if (rawNy > 1.02 && rawNy <= 2.35) {
      // Gentle sympathetic optical shimmer when pointer glides through upper hero near the glass
      interaction.targetX = nx;
      interaction.targetY = 0.08;
      interaction.targetEnergy = Math.max(0, 1 - (rawNy - 1.02) / 1.33) * 0.46;
    } else {
      interaction.targetEnergy = 0;
    }
  }

  function onPointerLeaveHero() {
    interaction.targetEnergy = 0;
  }

  function onStagePointerDown(e) {
    if (state.reducedMotion) return;
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    interaction.targetX = nx;
    interaction.targetY = ny;
    interaction.targetEnergy = 1;
    interaction.pulseOriginX = nx;
    interaction.pulseOriginY = ny;
    interaction.pulse = 0.005;
    interaction.pulseActive = true;
    telemetry.pulseCount += 1;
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

  renderFrame();
  syncLoop(false);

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
