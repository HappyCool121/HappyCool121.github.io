/**
 * Single-Lease Two-Pass WebGL2 Optical Fluted Glass Engine (v4)
 * Adapted from HappyCool121/Fluted-Glass-Shader-Showcase GLSL shaders
 * with zero runtime dependencies.
 *
 * v4 Upgrade:
 *  - Taller frameless top fluted-glass crown refracting a live 2D upside-down
 *    shallow-water physics ASCII simulation rendered in JetBrains Mono:
 *      1. Inverted ceiling-pool wave heightfield clinging to the top edge (y = 0)
 *         with live multi-harmonic capillary waves, caustics, and pointer/click wakes.
 *      2. Inverted-gravity ASCII splash droplets detaching downward from wave crests,
 *         decelerating, and accelerating BACK UPWARD into the ceiling pool where
 *         re-entry injects real secondary capillary ripples.
 *  - True optical Snell RGB refraction of `u_asciiWaterTex` through curved S-curve
 *    cylindrical glass reeds (crisp single-tap per channel — no mushy blur), while
 *    preserving the frosted 5-tap pastel daylight glass body and seamless bottom
 *    feather into pure #FFFFFF (letting low-dipping droplets emerge crisply).
 *  - Strict single-lease WebGL2 context (<= 1 active WebGL2 context globally).
 *  - Pauses requestAnimationFrame when offscreen, document.hidden, or reduced-motion.
 *  - Clean static Canvas2D / CSS fallback when WebGL2 is unavailable.
 */

export const FLUTED_PRESETS = Object.freeze({
  studio_mist: {
    id: 'studio_mist',
    name: 'Studio Mist',
    patternIndex: 0, // Silk Waves — tranquil horizontal daylight flow
    glassPattern: 's_curve',
    colorLeft: '#DDE7FF',
    colorMid: '#A5B9FF',
    colorAccent: '#F0F6FF',
    colorHighlight: '#FFFFFF',
    rightReturnColor: '#C5D5FF',
    creviceTint: '#8099DE',
    washCenter: 0.54,
    washWidth: 0.24,
    washStrength: 0.62,
    topAccentStrength: 0.52,
    phaseOffset: 0.18,
    fluteWidthPx: 44,
    curvature: 0.19,
    angleDeg: 7.5,
    refraction: 1.62,
    frost: 0.86,
    bottomFade: 0.30,
    fallbackGradient:
      'repeating-linear-gradient(96deg, rgba(255,255,255,0.62) 0px, rgba(255,255,255,0.62) 10px, rgba(142,166,255,0.14) 10px, rgba(142,166,255,0.14) 36px), linear-gradient(180deg, #DDE7FF 0%, #C2D3FF 42%, #EFF5FF 74%, #FFFFFF 100%)',
  },
});

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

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

// PASS 1: Continuous quiet daylight pastel backdrop behind the glass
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
  vec3 deepLeft = mix(u_colorLeft, u_creviceTint, 0.32);
  vec3 deepMid = mix(u_colorMid, u_creviceTint, 0.38);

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
  col = mix(col, u_colorAccent, smoothstep(0.08, 0.46, xDiag + (vUv.y - 0.35) * 0.18) * 0.52);

  float midBand = clamp(exp(-pow((xDiag - 0.34) / 0.24, 2.0)) * (0.48 + 0.56 * smoothstep(-0.15, 0.80, vUv.y + n2 * 0.16)), 0.0, 1.0);
  col = mix(col, u_colorMid, midBand * 0.80);

  float topGlow = smoothstep(0.24, 1.0, vUv.y + n2 * 0.12) * smoothstep(0.78, 0.0, abs(vUv.x - 0.44));
  col = mix(col, u_colorAccent, topGlow * u_topAccentStrength);

  float rightBand = clamp(exp(-pow((xDiag - 0.82) / 0.24, 2.0)) * (0.48 + 0.56 * smoothstep(-0.10, 0.78, vUv.y + n1 * 0.15)), 0.0, 1.0);
  col = mix(col, u_rightReturnColor, rightBand * 0.84);

  float w1 = sin((p.x * 2.4 + p.y * 1.6) + n1 * 1.4 - u_time * 0.58 + pulseRing * 2.2);
  float w2 = sin((p.x * 1.5 - p.y * 2.8) + n2 * 1.2 - u_time * 0.38);
  vec3 troughHue = mix(col * 0.85 + u_creviceTint * 0.15, mix(deepLeft, deepMid, smoothstep(0.18, 0.70, xDiag)), 0.32);
  col = mix(col, troughHue, smoothstep(-0.04, 0.90, -w1) * 0.30);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.34), smoothstep(0.32, 0.96, w1) * 0.46);
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.24), smoothstep(0.42, 0.98, w2) * 0.30);

  float washDist = (xDiag - u_washCenter) / u_washWidth;
  col = mix(col, mix(u_colorHighlight, u_colorAccent, 0.22), exp(-washDist * washDist) * u_washStrength * 0.42);

  vec3 tactileCobalt = vec3(0.48, 0.58, 1.0);
  vec3 tactileOrchid = vec3(0.92, 0.74, 0.99);
  col = mix(col, mix(tactileCobalt, u_colorHighlight, 0.42), ptrField * 0.32);
  col = mix(col, mix(tactileCobalt, tactileOrchid, 0.32), pulseRing * 0.42);

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);
  fragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}
`;

// PASS 2: Curved S-curve fluted glass refracting BOTH frosted pastel backdrop
// AND crisp upside-down water-physics ASCII art with Snell RGB dispersion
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

// Single-tap crisp sampler for upside-down ASCII water texture (no vertical wrap)
vec4 sampleAsciiWater(vec2 uv) {
  if (uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  vec2 clamped = vec2(clamp(uv.x, 0.001, 0.999), clamp(uv.y, 0.001, 0.999));
  return texture(u_asciiWaterTex, clamped);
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

  // Snell's law RGB refraction & chromatic dispersion
  float localRefraction = u_refraction * (1.0 + ptrLocal * 0.30 + pulseEnv * 0.40);
  vec3 incident = vec3(0.0, 0.0, -1.0);
  float dispSpread = 0.072 * min(localRefraction, 2.5) + (ptrLocal * 0.036 + pulseEnv * 0.052);
  vec3 refrR = refract(incident, Nscreen, 1.0 / max(1.12, 1.46 - dispSpread));
  vec3 refrG = refract(incident, Nscreen, 1.0 / 1.52);
  vec3 refrB = refract(incident, Nscreen, 1.0 / (1.58 + dispSpread));

  float bevelLensAmp = 1.0 + 1.45 * (bevelL + bevelR);
  float opticalThickness = 0.20 * localRefraction * bevelLensAmp;
  vec2 aspectScale = vec2(1.0 / max(u_aspect, 0.25), 1.0);

  vec2 uvR = vUv + refrR.xy * opticalThickness * aspectScale;
  vec2 uvG = vUv + refrG.xy * opticalThickness * aspectScale;
  vec2 uvB = vUv + refrB.xy * opticalThickness * aspectScale;

  // 1. Silky frosted pastel glass body from Pass 1 backdrop
  vec2 tangentStep = axisV * (0.0082 * clamp(localRefraction, 0.25, 2.2) * u_frost) * aspectScale;
  vec3 refractedCol = sampleRefracted(uvR, uvG, uvB, tangentStep);

  // Subtle chromatic bevel shimmer + internal lens caustics on glass body
  float edgeDispMask = clamp(bevelL * 0.92 + bevelR * 0.82, 0.0, 1.0);
  vec3 prismTint = vec3(
    0.5 + 0.5 * sin(t * 6.2831 + 0.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 2.4 + fluteId * 0.7),
    0.5 + 0.5 * sin(t * 6.2831 + 4.5 + fluteId * 0.7)
  );
  refractedCol = mix(
    refractedCol,
    mix(u_colorHighlight, prismTint, 0.26 + 0.22 * (ptrLocal + pulseEnv)),
    edgeDispMask * (0.12 + 0.22 * ptrLocal + 0.26 * pulseEnv) * min(localRefraction, 2.2)
  );

  float causticPrimary = exp(-pow((t - 0.24) / 0.10, 2.0));
  float causticSecondary = exp(-pow((t - 0.78) / 0.06, 2.0));
  float causticEnergy = clamp(
    (causticPrimary * 0.13 + causticSecondary * 0.08) * clamp(localRefraction, 0.0, 2.2) * 1.08 * seam
      + (ptrWide * 0.22 + pulseEnv * 0.30) * causticPrimary * seam,
    0.0,
    0.72
  );
  refractedCol = mix(refractedCol, u_colorHighlight, causticEnergy);

  // 2. Crisp optical Snell-refracted upside-down water-physics ASCII layer
  //    Uses the exact same curved cylindrical reed normal & RGB Snell dispersion vectors,
  //    calibrated so every monospace glyph bends visibly across reeds without blurring to mush.
  float bottomMask = smoothstep(0.0, max(0.001, u_bottomFade), vUv.y);
  float glassFeather = pow(bottomMask, 0.88);
  float asciiGlassAmt = smoothstep(0.04, max(0.20, u_bottomFade * 0.88), vUv.y);

  // Cylindrical reed magnification & bevel compression shift
  float asciiBevelAmp = 1.0 + 1.15 * (bevelL + bevelR);
  float asciiThickness = 0.115 * localRefraction * asciiBevelAmp * asciiGlassAmt;
  // Slightly amplify chromatic dispersion near cylindrical reed bevels for unmistakable Snell prism rim
  vec2 asciiDispCenter = refrG.xy * asciiThickness * aspectScale;
  vec2 asciiDispR = (refrR.xy - refrG.xy) * (1.35 + 1.15 * edgeDispMask) * asciiThickness * aspectScale;
  vec2 asciiDispB = (refrB.xy - refrG.xy) * (1.35 + 1.15 * edgeDispMask) * asciiThickness * aspectScale;

  vec2 asciiUvR = vUv + asciiDispCenter + asciiDispR;
  vec2 asciiUvG = vUv + asciiDispCenter;
  vec2 asciiUvB = vUv + asciiDispCenter + asciiDispB;

  vec4 aR = sampleAsciiWater(asciiUvR);
  vec4 aG = sampleAsciiWater(asciiUvG);
  vec4 aB = sampleAsciiWater(asciiUvB);
  float asciiCoverage = max(aG.a, max(aR.a, aB.a));

  // Physically faithful per-channel RGB ink absorption behind the curved glass reed
  float inkBehindGlass = 0.90;
  vec3 refractedWithAscii = vec3(
    mix(refractedCol.r, aR.r, aR.a * inkBehindGlass),
    mix(refractedCol.g, aG.g, aG.a * inkBehindGlass),
    mix(refractedCol.b, aB.b, aB.a * inkBehindGlass)
  );
  // Subtle cylindrical lens focal brightening along the flute center where light focuses through water
  refractedCol = mix(refractedCol, refractedWithAscii, asciiGlassAmt);

  // 3. Schlick Fresnel + daylight softbox clearcoat reflections over the fluted glass surface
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

  float pointerSpec = (pow(NdotHp, 18.0) * 0.48 + pow(NdotHp, 56.0) * 0.68) * ptrWide;
  float rippleSpec = pow(NdotH, 16.0) * 0.60 * pulseEnv;
  float spec = pow(NdotH, 9.5) * 0.24 + pow(NdotH, 40.0) * 0.56 + pow(NdotH2, 30.0) * 0.20 * min(u_refraction, 1.8) + pointerSpec + rippleSpec;
  float shoulder = smoothstep(0.02, 0.10, t) * smoothstep(0.28, 0.09, t) * (0.22 + 0.20 * (ptrWide + pulseEnv));
  float reflectionAmt = clamp(((spec + shoulder) * (0.28 + 0.72 * seam) + fresnel * 0.26 * min(localRefraction, 1.8) * seam) * 1.02, 0.0, 1.0);

  // Preserve crisp dark ASCII readability beneath specular glass sheen
  float specPreserve = mix(1.0, 0.56, asciiCoverage * asciiGlassAmt);
  vec3 litCol = mix(refractedCol, u_colorHighlight, reflectionAmt * 0.68 * specPreserve);

  vec3 prismEdgeAccent = mix(vec3(0.133, 0.20, 1.0), vec3(0.851, 0.275, 0.937), smoothstep(0.15, 0.85, t));
  litCol = mix(litCol, mix(u_colorHighlight, prismEdgeAccent, 0.42), clamp((ptrLocal * 0.22 + pulseEnv * 0.34) * edgeDispMask * seam, 0.0, 0.45));

  // Soft studio wash + delicate flute crevice depth (preserving ASCII clarity)
  float xDiagWash = vUv.x - (vUv.y - 0.5) * 0.18;
  float washDist = (xDiagWash - u_washCenter) / u_washWidth;
  float wash = exp(-washDist * washDist);
  litCol = mix(litCol, mix(u_colorHighlight, u_colorAccent, 0.22), wash * u_washStrength * 0.28 * specPreserve);

  vec3 glassEdgeTint = mix(refractedCol * 0.80 + u_creviceTint * 0.20, u_creviceTint, 0.24);
  vec3 washAwareEdge = mix(glassEdgeTint, mix(u_creviceTint, u_colorHighlight, 0.70), wash * 0.52);
  float seamMix = mix(0.58, 1.0, seam);
  float aoMix = mix(0.88, 1.0, edgeShadow);
  litCol = mix(washAwareEdge, litCol, seamMix * aoMix);

  float glassEdgeCatch = exp(-pow((t - 0.062) / 0.017, 2.0)) * clamp(u_refraction, 0.25, 2.0);
  litCol = mix(litCol, u_colorHighlight, clamp(glassEdgeCatch * 0.52 * specPreserve, 0.0, 0.88));

  // 4. Seamless bottom dissolve of glass into #FFFFFF studio ground,
  //    letting inverted-gravity splash droplets that dip into the lowest 20% emerge crisply!
  litCol = mix(vec3(1.0), litCol, glassFeather);

  float emergingWeight = (1.0 - asciiGlassAmt) * smoothstep(0.0, 0.045, vUv.y);
  if (emergingWeight > 0.005) {
    vec4 dropSample = sampleAsciiWater(asciiUvG);
    litCol = mix(litCol, dropSample.rgb, dropSample.a * emergingWeight * 0.94);
  }

  float dither = (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0);
  fragColor = vec4(clamp(litCol + dither, 0.0, 1.0), 1.0);
}
`;

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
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
 * Live 2D Upside-Down Shallow-Water Physics ASCII Simulation
 *
 * - Inverted ceiling-pool wave heightfield clinging to the top edge (y = 0)
 * - Hanging undulating meniscus around ~56% of band height
 * - Inverted-gravity droplets (ay < 0) detaching downward and falling BACK UPWARD
 *   into the ceiling pool, triggering secondary capillary ripples on re-entry.
 */
function createUpsideDownAsciiWaterSim() {
  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d', { alpha: true });

  let cols = 148;
  let rows = 14;
  let pxW = 1440;
  let pxH = 180;
  let dpr = 1;
  let h = new Float32Array(cols);
  let v = new Float32Array(cols);
  let surface = new Float32Array(cols);

  const droplets = [];
  const MAX_DROPLETS = 38;
  const DROP_GLYPHS = ['◦', 'o', '·', ':', '+'];
  let simClock = 1.65;
  let nextAmbientDripAt = 1.85;
  let dripSeq = 0;
  let totalDropletsSpawned = 0;
  let disturbanceCount = 0;
  let lastActiveGlyphCells = 0;
  let lastWaveEnergy = 0;

  // Deterministic pseudo-random helper for calm, reproducible organic drips
  function hashRand(seed) {
    let n = Math.imul((seed | 0) ^ 0x45d9f3b, 0x27d4eb2d);
    n = Math.imul(n ^ (n >>> 15), 0x165667b1);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function ambientSurfaceOffset(nx, t) {
    return (
      0.072 * Math.sin(nx * 9.6 - t * 1.38) +
      0.044 * Math.sin(nx * 17.6 + t * 1.02 + 0.8) +
      0.022 * Math.cos(nx * 28.4 - t * 1.96)
    );
  }

  function recomputeSurface() {
    const baseMeniscus = 0.56;
    const denom = Math.max(1, cols - 1);
    let energySum = 0;
    for (let i = 0; i < cols; i += 1) {
      const nx = i / denom;
      const amb = ambientSurfaceOffset(nx, simClock);
      surface[i] = clamp(baseMeniscus + amb + h[i], 0.16, 0.84);
      energySum += h[i] * h[i] + v[i] * v[i] * 0.04;
    }
    lastWaveEnergy = Math.sqrt(energySum / cols);
  }

  function resize(cssWidth, cssHeight, nextDpr) {
    const safeW = Math.max(240, cssWidth);
    const safeH = Math.max(110, cssHeight);
    const nextPxW = Math.max(2, Math.round(safeW * nextDpr));
    const nextPxH = Math.max(2, Math.round(safeH * nextDpr));
    const targetCols = clamp(Math.round(safeW / 9.2), 48, 168);
    const targetRows = clamp(Math.round(safeH / 12.6), 11, 16);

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
    recomputeSurface();
    return true;
  }

  function spawnDroplet(nx, yStart, vx, vy, accent = false) {
    if (droplets.length >= MAX_DROPLETS) {
      droplets.shift();
    }
    dripSeq += 1;
    const r = hashRand(dripSeq * 97 + Math.floor(simClock * 60));
    const glyph = accent && r > 0.45 ? (r > 0.72 ? '+' : '◦') : DROP_GLYPHS[Math.floor(r * DROP_GLYPHS.length)];
    droplets.push({
      x: clamp(nx, 0.02, 0.98),
      y: clamp(yStart, 0.24, 0.92),
      vx,
      vy, // positive = traveling downward away from ceiling; inverted gravity pulls vy negative (UPWARD!)
      glyph,
      accent,
      age: 0,
      maxAge: 2.8,
      reentered: false,
    });
    totalDropletsSpawned += 1;
  }

  function spawnAmbientDrip(preferredNx = null) {
    recomputeSurface();
    dripSeq += 1;
    let bestCol = Math.floor(
      clamp(preferredNx !== null ? preferredNx : 0.08 + hashRand(dripSeq * 131 + 17) * 0.84, 0.05, 0.95) * (cols - 1),
    );
    // Snap to a nearby local hanging wave crest for natural droplet detachment
    if (preferredNx === null) {
      let bestSurf = -1;
      const start = Math.max(2, bestCol - 10);
      const end = Math.min(cols - 3, bestCol + 10);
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
    const vy = 0.42 + r1 * 0.30; // arcs gracefully downward into open lower band & feather zone, then accelerates UPWARD
    const vx = (r2 - 0.5) * 0.045;
    spawnDroplet(nx, surface[bestCol] + 0.025, vx, vy, r1 > 0.74);
    // Gentle upward recoil ripple where droplet detaches
    v[bestCol] -= 0.16;
  }

  function injectPointerWake(nx, vxNorm, vyNorm, energy) {
    if (energy <= 0.01) return;
    const centerCol = clamp(nx, 0, 1) * (cols - 1);
    const speed = Math.min(3.5, Math.hypot(vxNorm, vyNorm));
    const radius = Math.max(2.6, cols * 0.036);
    const minC = Math.max(0, Math.floor(centerCol - radius * 2.2));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 2.2));
    const impulse = clamp(vyNorm * 0.55 + Math.abs(vxNorm) * 0.42, -1.6, 1.6) * energy;

    for (let i = minC; i <= maxC; i += 1) {
      const dist = (i - centerCol) / radius;
      const w = Math.exp(-dist * dist);
      // Directional asymmetric push: crest ahead of sweep, trough behind
      const dirTerm = (i - centerCol) * clamp(vxNorm, -1.5, 1.5) * 0.16 * w;
      v[i] = clamp(v[i] + (impulse * 0.72 + dirTerm) * w, -3.2, 3.2);
    }
    disturbanceCount += 1;

    if (speed > 0.38 && droplets.length < MAX_DROPLETS) {
      const colIdx = clamp(Math.round(centerCol), 0, cols - 1);
      const r = hashRand(disturbanceCount * 53 + colIdx);
      if (r > 0.42) {
        const dropVy = 0.44 + Math.min(0.42, speed * 0.14);
        const dropVx = clamp(vxNorm * 0.06, -0.14, 0.14) + (r - 0.5) * 0.05;
        spawnDroplet(nx, surface[colIdx] + 0.02, dropVx, dropVy, r > 0.68);
      }
    }
  }

  function injectClickSplash(nx) {
    recomputeSurface();
    const centerCol = clamp(nx, 0.02, 0.98) * (cols - 1);
    const radius = Math.max(3.2, cols * 0.044);
    const minC = Math.max(0, Math.floor(centerCol - radius * 3.0));
    const maxC = Math.min(cols - 1, Math.ceil(centerCol + radius * 3.0));

    // Dramatic splash crater: center recessed upward toward ceiling, rim pushed downward
    for (let i = minC; i <= maxC; i += 1) {
      const d = (i - centerCol) / radius;
      const mexicanHat = (1.0 - 1.35 * d * d) * Math.exp(-0.55 * d * d);
      h[i] = clamp(h[i] - mexicanHat * 0.16, -0.32, 0.28);
      v[i] = clamp(v[i] - mexicanHat * 1.45, -3.6, 3.6);
    }
    disturbanceCount += 1;

    const colIdx = clamp(Math.round(centerCol), 0, cols - 1);
    const baseY = surface[colIdx] + 0.02;
    const burstCount = 8;
    for (let k = 0; k < burstCount; k += 1) {
      const frac = (k / (burstCount - 1)) * 2 - 1; // -1..+1 fan
      const jitter = hashRand(disturbanceCount * 101 + k * 29);
      const dropVx = frac * (0.09 + jitter * 0.06);
      const dropVy = 0.52 + (1 - Math.abs(frac) * 0.45) * (0.28 + jitter * 0.18);
      spawnDroplet(
        clamp(nx + frac * 0.022, 0.02, 0.98),
        baseY + jitter * 0.03,
        dropVx,
        dropVy,
        k % 2 === 0,
      );
    }
  }

  function step(dt) {
    const safeDt = clamp(dt, 0.001, 0.05);
    simClock += safeDt;

    // 1. Integrate 1D damped shallow-water wave PDE (2 sub-steps for crisp stability)
    const subSteps = 2;
    const subDt = safeDt / subSteps;
    const c2 = 175.0; // capillary propagation stiffness
    const springK = 6.5;
    const damping = 1.62;

    for (let s = 0; s < subSteps; s += 1) {
      for (let i = 0; i < cols; i += 1) {
        const left = i > 0 ? h[i - 1] : h[i];
        const right = i < cols - 1 ? h[i + 1] : h[i];
        const lap = left + right - 2 * h[i];
        const acc = c2 * lap - springK * h[i] - damping * v[i];
        v[i] += acc * subDt;
      }
      for (let i = 0; i < cols; i += 1) {
        h[i] = clamp(h[i] + v[i] * subDt, -0.32, 0.30);
      }
    }

    recomputeSurface();

    // 2. Ambient autonomous micro-drips at rest (~every 1.6-2.0s)
    if (simClock >= nextAmbientDripAt) {
      spawnAmbientDrip();
      dripSeq += 1;
      nextAmbientDripAt = simClock + 1.55 + hashRand(dripSeq * 61 + 3) * 0.55;
    }

    // 3. Advance inverted-gravity ASCII droplets (ay < 0 -> fall UPWARD back into ceiling pool!)
    const invertedGravity = -1.28;
    for (let i = droplets.length - 1; i >= 0; i -= 1) {
      const d = droplets[i];
      d.age += safeDt;
      d.vy += invertedGravity * safeDt;
      d.x += d.vx * safeDt;
      d.y += d.vy * safeDt;
      d.vx *= Math.exp(-safeDt * 1.1);

      // Soft bottom cushion so droplets never escape canvas bottom before reversing upward
      if (d.y > 0.94) {
        d.y = 0.94;
        if (d.vy > 0) d.vy *= -0.35;
      }

      const colIdx = clamp(Math.round(d.x * (cols - 1)), 0, cols - 1);
      const localMeniscus = surface[colIdx];

      // Re-entry into the inverted ceiling pool triggers a real secondary capillary ripple!
      if (d.vy < 0 && d.y <= localMeniscus + 0.012 && d.age > 0.14) {
        const impact = clamp(Math.abs(d.vy) * 0.82, 0.18, 0.95);
        v[colIdx] = clamp(v[colIdx] - impact, -3.2, 3.2);
        if (colIdx > 0) v[colIdx - 1] = clamp(v[colIdx - 1] - impact * 0.52, -3.2, 3.2);
        if (colIdx < cols - 1) v[colIdx + 1] = clamp(v[colIdx + 1] - impact * 0.52, -3.2, 3.2);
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
    offCtx.clearRect(0, 0, pxW, pxH);

    const cellW = pxW / cols;
    const cellH = pxH / rows;
    const fontPx = Math.max(9, Math.round(Math.min(cellH * 0.94, cellW * 1.46)));

    offCtx.font = `500 ${fontPx}px ${MONO_FONT}`;
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';

    let activeCells = 0;
    const cellNormH = 1 / rows;
    const denomCols = Math.max(1, cols - 1);

    // 1. Render upside-down ceiling pool body & undulating meniscus
    for (let i = 0; i < cols; i += 1) {
      const nx = i / denomCols;
      const surfY = surface[i];
      const leftS = i > 0 ? surface[i - 1] : surfY;
      const rightS = i < cols - 1 ? surface[i + 1] : surfY;
      const slope = (rightS - leftS) * cols * 0.5;
      const curv = (leftS + rightS - 2 * surfY) * cols;
      const localEnergy = Math.abs(h[i]) * 5.2 + Math.abs(v[i]) * 0.55;
      const cx = (i + 0.5) * cellW;

      for (let r = 0; r < rows; r += 1) {
        const rowY = (r + 0.5) / rows;
        if (rowY > surfY + cellNormH * 0.36) continue;

        const distToMeniscus = surfY - rowY;
        const isMeniscus = distToMeniscus <= cellNormH * 0.88;
        const depth = clamp(rowY / Math.max(0.14, surfY), 0, 1);

        // Moving fluid caustic interference pattern inside the upside-down water volume
        const caustic =
          Math.sin(nx * 16.5 - rowY * 8.5 - simClock * 1.75 + slope * 0.55) +
          0.55 * Math.cos(nx * 29.0 + rowY * 12.0 + simClock * 1.25 - curv * 0.8);

        let glyph = '';
        let fill = '';

        if (isMeniscus) {
          // Crisp high-contrast inverted waterline crest
          if (localEnergy > 0.55 || caustic > 1.05) {
            glyph = caustic > 1.2 ? '+' : '◦';
            fill = localEnergy > 0.8 ? 'rgba(192, 38, 211, 0.96)' : 'rgba(22, 40, 230, 0.96)';
          } else if (Math.abs(slope) > 0.35) {
            glyph = '~';
            fill = 'rgba(22, 40, 230, 0.94)';
          } else {
            glyph = (i + Math.floor(simClock * 3)) % 5 === 0 ? '◦' : '≈';
            fill = (i % 3 === 0) ? 'rgba(17, 22, 37, 0.92)' : 'rgba(22, 40, 230, 0.92)';
          }
        } else if (depth > 0.56) {
          // Mid-to-lower hanging water band: dynamic capillary wave contours + caustic sparkle
          if (caustic > 1.08) {
            glyph = localEnergy > 0.35 ? '*' : '+';
            fill = localEnergy > 0.45 ? 'rgba(192, 38, 211, 0.88)' : 'rgba(22, 40, 230, 0.90)';
          } else if (caustic > 0.25) {
            glyph = Math.abs(slope) > 0.25 ? '~' : '≈';
            fill = 'rgba(22, 40, 230, 0.82)';
          } else if (caustic > -0.45) {
            glyph = (i + r) % 2 === 0 ? '-' : ':';
            fill = 'rgba(17, 22, 37, 0.78)';
          } else if (caustic > -1.0) {
            glyph = '·';
            fill = 'rgba(22, 40, 230, 0.68)';
          } else {
            // Subtle open liquid breathing pocket
            continue;
          }
        } else {
          // Deep top-ceiling volume (y near 0): rich architectural fluid density lines
          if (caustic > 1.02) {
            glyph = (i + r) % 3 === 0 ? '*' : '≈';
            fill = 'rgba(22, 40, 230, 0.88)';
          } else if (caustic > 0.15) {
            glyph = depth < 0.26 ? '≈' : '~';
            fill = 'rgba(17, 22, 37, 0.82)';
          } else if (caustic > -0.55) {
            glyph = (r % 2 === 0) ? '=' : '-';
            fill = 'rgba(22, 40, 230, 0.72)';
          } else if (caustic > -1.05) {
            glyph = ':';
            fill = 'rgba(17, 22, 37, 0.62)';
          } else {
            glyph = '·';
            fill = 'rgba(17, 22, 37, 0.46)';
          }
        }

        if (glyph) {
          offCtx.fillStyle = fill;
          offCtx.fillText(glyph, cx, (r + 0.5) * cellH);
          activeCells += 1;
        }
      }
    }

    // 2. Render inverted-gravity ASCII splash droplets (arcing down & accelerating BACK UP)
    for (let k = 0; k < droplets.length; k += 1) {
      const d = droplets[k];
      const dx = d.x * pxW;
      const dy = d.y * pxH;
      const fade = clamp(1 - d.age / d.maxAge, 0.25, 1);

      // Delicate trailing wake dot behind fast droplets
      if (Math.abs(d.vy) > 0.22) {
        const trailX = dx - d.vx * pxW * 0.035;
        const trailY = dy - d.vy * pxH * 0.045;
        offCtx.fillStyle = `rgba(22, 40, 230, ${(0.44 * fade).toFixed(3)})`;
        offCtx.fillText('·', trailX, trailY);
      }

      if (d.accent) {
        offCtx.fillStyle =
          d.vy < 0
            ? `rgba(192, 38, 211, ${(0.92 * fade).toFixed(3)})` // orchid shimmer as droplet rises back up
            : `rgba(22, 40, 230, ${(0.96 * fade).toFixed(3)})`;
      } else {
        offCtx.fillStyle =
          k % 3 === 0
            ? `rgba(17, 22, 37, ${(0.92 * fade).toFixed(3)})`
            : `rgba(22, 40, 230, ${(0.95 * fade).toFixed(3)})`;
      }
      offCtx.fillText(d.glyph, dx, dy);
      activeCells += 1;
    }

    lastActiveGlyphCells = activeCells;
  }

  // Pre-warm initial resting wave state + seed 4 serene suspended droplets for immediate life
  recomputeSurface();
  spawnAmbientDrip(0.18);
  spawnAmbientDrip(0.42);
  spawnAmbientDrip(0.67);
  spawnAmbientDrip(0.86);
  for (let i = 0; i < 16; i += 1) {
    step(0.024);
  }

  return {
    canvas: offCanvas,
    resize,
    step,
    renderToCanvas,
    injectPointerWake,
    injectClickSplash,
    getTelemetry() {
      return {
        asciiWaterReady: true,
        asciiCols: cols,
        asciiRows: rows,
        activeGlyphCells: lastActiveGlyphCells,
        activeDroplets: droplets.length,
        totalDropletsSpawned,
        waveEnergy: Number(lastWaveEnergy.toFixed(4)),
        disturbanceCount,
      };
    },
  };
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

  const asciiSim = createUpsideDownAsciiWaterSim();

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
    const h = Math.max(120, rect.height || 180);
    asciiSim.resize(w, h, dpr);
    asciiSim.renderToCanvas();

    const ctx2d = canvas.getContext('2d');
    if (ctx2d) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      const grad = ctx2d.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#DDE7FF');
      grad.addColorStop(0.55, '#ECF4FF');
      grad.addColorStop(1, '#FFFFFF');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);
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

  // Texture unit 1: live offscreen Canvas2D upside-down ASCII water simulation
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
    // Flip Y so Canvas2D top (y = 0 ceiling pool) maps to WebGL top (vUv.y = 1.0)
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

    if (interaction.pulseActive) {
      interaction.pulse += dt / 1.1;
      if (interaction.pulse >= 1) {
        interaction.pulse = 0;
        interaction.pulseActive = false;
      }
    }

    // Step upside-down shallow-water ASCII physics & upward-falling droplets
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
        asciiSim.injectPointerWake(nx, vxNorm, 0.35, 0.92);
        interaction.lastWakeX = nx;
        interaction.lastWakeAt = now;
      }
    } else if (rawNy > 1.06 && rawNy <= 2.15) {
      // Gentle sympathetic optical shimmer & soft capillary wake when gliding in upper hero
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

  // Re-render once JetBrains Mono font finishes loading so ASCII glyphs use exact metrics
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeLease === api) {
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
