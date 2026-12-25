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

${NOISE_GLSL}

void main() {
  float waveAspect = clamp(u_aspect, 1.35, 4.0);
  vec2 p = (vUv - 0.5) * vec2(waveAspect, 1.0);
  vec3 deepLeft = mix(u_colorLeft, u_creviceTint, 0.36);
  vec3 deepMid = mix(u_colorMid, u_creviceTint, 0.42);

  vec2 flowA = vec2(p.x * 0.48, p.y * 0.85) + vec2(-0.14, 0.05) * u_time;
  float n1 = snoise(flowA + vec2(u_phaseOffset * 6.0, 0.0));
  float n2 = snoise(flowA * 1.55 + vec2(n1 * 0.65 + 3.1, -n1 * 0.52) + vec2(0.0, -0.09) * u_time);

  float xDiag = vUv.x - (vUv.y - 0.5) * 0.16 + n1 * 0.08 + 0.03 * sin(u_time * 0.25 + vUv.y * 2.2);
  vec3 col = u_colorLeft;
  col = mix(col, u_colorAccent, smoothstep(0.08, 0.46, xDiag + (vUv.y - 0.35) * 0.18) * 0.50);

  float midBand = clamp(exp(-pow((xDiag - 0.34) / 0.24, 2.0)) * (0.50 + 0.56 * smoothstep(-0.15, 0.80, vUv.y + n2 * 0.16)), 0.0, 1.0);
  col = mix(col, u_colorMid, midBand * 0.86);

  float topGlow = smoothstep(0.24, 1.0, vUv.y + n2 * 0.12) * smoothstep(0.78, 0.0, abs(vUv.x - 0.44));
  col = mix(col, u_colorAccent, topGlow * u_topAccentStrength);

  float rightBand = clamp(exp(-pow((xDiag - 0.82) / 0.24, 2.0)) * (0.48 + 0.58 * smoothstep(-0.10, 0.78, vUv.y + n1 * 0.15)), 0.0, 1.0);
  col = mix(col, u_rightReturnColor, rightBand * 0.88);

  float w1 = sin((p.x * 2.4 + p.y * 1.6) + n1 * 1.4 - u_time * 0.58);
  float w2 = sin((p.x * 1.5 - p.y * 2.8) + n2 * 1.2 - u_time * 0.38);
  vec3 troughHue = mix(col * 0.82 + u_creviceTint * 0.18, mix(deepLeft, deepMid, smoothstep(0.18, 0.70, xDiag)), 0.36);
  col = mix(col, troughHue, smoothstep(-0.04, 0.90, -w1) * 0.36);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.34), smoothstep(0.32, 0.96, w1) * 0.46);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.24), smoothstep(0.42, 0.98, w2) * 0.30);

  float washDist = (xDiag - u_washCenter) / u_washWidth;
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.22), exp(-washDist * washDist) * u_washStrength * 0.42);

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

  // Organic S-curve vertical optical flutes
  float sFreq = 2.4;
  float sAmp = max(0.018, u_curvature * 1.15);
  float waveOffset = sAmp * sin(v * sFreq + 0.35);
  float slope = sAmp * sFreq * cos(v * sFreq + 0.35);
  float phase = (u + waveOffset) * u_freq + u_phaseOffset;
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

  // Snell's law RGB refraction & chromatic dispersion
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float dispSpread = 0.062 * min(u_refraction, 2.5);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.12, 1.47 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);
  vec3 refrB = refract(incident, Nscreen, 1.0 / (1.57 + dispSpread));

  float bevelLensAmp = 1.0 + 1.45 * (bevelL + bevelR);
  float opticalThickness = 0.20 * u_refraction * bevelLensAmp;
  vec2 aspectScale = vec2(1.0 / max(u_aspect, 0.25), 1.0);

  vec2 uvR = vUv + refrR.xy * opticalThickness * aspectScale;
  vec2 uvG = vUv + refrG.xy * opticalThickness * aspectScale;
  vec2 uvB = vUv + refrB.xy * opticalThickness * aspectScale;

  vec2 tangentStep = axisV * (0.0082 * clamp(u_refraction, 0.25, 2.2) * u_frost) * aspectScale;
  vec3 refractedCol = sampleRefracted(uvR, uvG, uvB, tangentStep);

  // Subtle chromatic bevel shimmer + internal lens caustics
  float edgeDispMask = clamp(bevelL * 0.92 + bevelR * 0.82, 0.0, 1.0);
  vec3 prismTint = vec3(
    0.5 + 0.5 * sin(t * 6.2831 + 0.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 2.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 4.5 + fluteId * 0.7)
  );
  refractedCol = mix(refractedCol, mix(u_colorHighlight, prismTint, 0.28), edgeDispMask * 0.14 * min(u_refraction, 2.0));

  float causticPrimary = exp(-pow((t - 0.24) / 0.10, 2.0));
  float causticSecondary = exp(-pow((t - 0.78) / 0.06, 2.0));
  float causticEnergy = clamp((causticPrimary * 0.16 + causticSecondary * 0.09) * clamp(u_refraction, 0.0, 2.2) * 1.12 * seam, 0.0, 0.70);
  refractedCol = mix(refractedCol, u_colorHighlight, causticEnergy);

  // Schlick Fresnel + daylight softbox clearcoat reflections
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.48, 0.36, 0.80));
  vec3 H = normalize(L + V);
  vec3 L2 = normalize(vec3(0.62, -0.28, 0.73));
  vec3 H2 = normalize(L2 + V);

  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float NdotH2 = clamp(dot(N, H2), 0.0, 1.0);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.2);

  float spec = pow(NdotH, 9.5) * 0.28 + pow(NdotH, 40.0) * 0.66 + pow(NdotH2, 30.0) * 0.24 * min(u_refraction, 1.8);
  float shoulder = smoothstep(0.02, 0.10, t) * smoothstep(0.28, 0.09, t) * 0.26;
  float reflectionAmt = clamp(((spec + shoulder) * (0.28 + 0.72 * seam) + fresnel * 0.30 * min(u_refraction, 1.8) * seam) * 1.10, 0.0, 1.0);

  vec3 litCol = mix(refractedCol, u_colorHighlight, reflectionAmt * 0.78);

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
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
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
