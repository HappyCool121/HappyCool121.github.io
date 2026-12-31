/**
 * 14 Bespoke Concept-Matched ASCII + 4x4 Bayer-Dither Direct-Manipulation Artworks
 * Solar Dark Edition (v8) — tuned for deep obsidian space (#06070A) at 2x DPR
 * with cohesive solar & starlight palette restraint:
 *   - Ground: pure transparent over #06070A obsidian space
 *   - Starlight Ink: #EAEFF8
 *   - Bright Solar Gold: #FFD43B
 *   - Vivid Solar Amber: #FF7A14
 *   - Incandescent Starlight White: #FFFFFF
 *   - Muted Cosmic Slate: #758096
 *
 * Golden Invariant:
 *   - At rest (io.hoverAlpha === 0 && io.pulses.length === 0 && default state),
 *     every artwork renders its exact serene gallery composition.
 *   - Under pointer hover, drag, click, or tap, each canvas comes alive as a
 *     concept-matched physics instrument with smooth exponential decay back to rest.
 *   - requestAnimationFrame runs ONLY while its project section is in-viewport via
 *     IntersectionObserver, document is visible, and prefers-reduced-motion is not reduce.
 */

import { CANOPY_DATA, getDecodedCanopyCells } from './botanical-ascii.js';

const VOID_BG = '#06070A';
const INK = '#EAEFF8';
const KLEIN = '#FFD43B'; // Bright Solar Gold (primary luminous accent)
const ORCHID = '#FF7A14'; // Vivid Solar Amber-Orange (high-energy flare accent)
const WHITE_HOT = '#FFFFFF';
const MIST = '#758096';
const HAIRLINE = 'rgba(234, 239, 248, 0.16)';
const FONT_FAMILY = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

// Ordered 4x4 Bayer matrix normalized to [0, 1)
const BAYER_4 = [
  0 / 16,  8 / 16,  2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16,  6 / 16,
  3 / 16, 11 / 16,  1 / 16,  9 / 16,
  15 / 16, 7 / 16, 13 / 16,  5 / 16,
];

function bayer(gx, gy) {
  return BAYER_4[((gy & 3) << 2) | (gx & 3)];
}

function hash2(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, f) {
  return a + (b - a) * f;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function createDefaultIo(w = 560, h = 320) {
  return {
    x: w * 0.5,
    y: h * 0.5,
    rawX: w * 0.5,
    rawY: h * 0.5,
    nx: 0.5,
    ny: 0.5,
    vx: 0,
    vy: 0,
    speed: 0,
    active: false,
    down: false,
    dragging: false,
    dragDx: 0,
    dragDy: 0,
    hoverAlpha: 0,
    dt: 0.016,
    pulses: [],
    clickCount: 0,
    state: {},
  };
}

function consumeNewPulses(io, onPulse) {
  const st = io.state;
  if (typeof st._lastPulseId !== 'number') st._lastPulseId = 0;
  for (let i = 0; i < io.pulses.length; i += 1) {
    const p = io.pulses[i];
    if (p.id > st._lastPulseId) {
      st._lastPulseId = p.id;
      onPulse(p);
    }
  }
}

function drawCrosshair(ctx, x, y, r = 5, color = INK, alpha = 0.72) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(ix - r, iy, r * 2 + 1, 1);
  ctx.fillRect(ix, iy - r, 1, r * 2 + 1);
  ctx.restore();
}

function drawMicroLabel(ctx, text, x, y, color = MIST, align = 'left', alpha = 0.9) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(x), Math.round(y));
  ctx.restore();
}

function drawRulerTicks(ctx, x0, y0, len, count, vertical = false, color = MIST, alpha = 0.55) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i <= count; i += 1) {
    const f = i / count;
    const major = i % 4 === 0;
    const tick = major ? 6 : 3;
    if (vertical) {
      const y = Math.round(y0 + f * len);
      ctx.fillRect(Math.round(x0), y, tick, 1);
    } else {
      const x = Math.round(x0 + f * len);
      ctx.fillRect(x, Math.round(y0), 1, tick);
    }
  }
  ctx.restore();
}

/* ============================================================================
   01 · SLARP — Braided Impulse-to-Sine Waveform (Pluckable Needles & Strands)
   ============================================================================ */
function drawSlarp(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cy = Math.round(h * 0.54);
  const xStart = Math.round(w * 0.05);
  const xEnd = Math.round(w * 0.84);
  const span = xEnd - xStart;
  const braidStart = xStart + span * 0.34;
  const braidLen = xEnd - braidStart;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (!st.sparks) st.sparks = [];

  // Spawn rising ASCII pluck sparks when sweeping across left audio needles
  const onLeftNeedles = ha > 0.05 && io.x >= xStart - 16 && io.x <= xStart + span * 0.52;
  if (onLeftNeedles && io.speed > 35 && st.sparks.length < 36) {
    const count = Math.min(3, Math.ceil(io.speed / 260));
    for (let k = 0; k < count; k += 1) {
      const jitter = (hash2(Math.round(io.x) + k * 13, Math.floor(t * 60)) - 0.5) * 24;
      st.sparks.push({
        x: io.x + jitter,
        y: cy - 10 - hash2(k, Math.floor(t * 50)) * 22,
        vx: clamp(io.vx * 0.14, -55, 55) - 18,
        vy: -(38 + hash2(k * 7, Math.floor(t * 90)) * 52 + Math.min(50, io.speed * 0.08)),
        life: 0,
        maxLife: 0.65 + hash2(k, 19) * 0.45,
        ch: ['·', ':', '+', '◦', '│'][Math.floor(hash2(k + 5, Math.floor(t * 45)) * 5)],
        orchid: hash2(k * 11, Math.floor(t * 60)) > 0.72,
      });
    }
  }

  // Quiet horizontal axis
  ctx.fillStyle = HAIRLINE;
  ctx.fillRect(xStart, cy, Math.round(w * 0.82), 1);

  // Left-side raw impulse audio needles (quantized to crisp 2px pixel steps)
  const step = 3;
  const velBoost = clamp(io.speed / 420, 0, 1.0);
  for (let x = xStart; x < xStart + span * 0.50; x += step) {
    const u = (x - xStart) / (span * 0.50);
    const env = Math.sin(u * Math.PI) * Math.pow(1 - u * 0.45, 0.7);
    const n1 = Math.sin(u * 46 - t * 3.1) * Math.cos(u * 19 + t * 1.4);
    const n2 = hash2(Math.round(x / step), Math.floor(t * 2.2)) - 0.5;
    let baseAmp = Math.abs(n1 * 0.65 + n2 * 0.55) * env * h * 0.34;

    // Tactile pluck amplification near pointer
    let pluck = 0;
    if (onLeftNeedles) {
      const dx = (x - io.x) / 38;
      pluck = Math.exp(-dx * dx) * ha * (0.48 + velBoost * 0.85);
    }

    // Acoustic click wave packet travelling from left needles into braided strands
    let pulseLift = 0;
    for (let p = 0; p < io.pulses.length; p += 1) {
      const prog = io.pulses[p].age / io.pulses[p].maxAge;
      const waveX = xStart + prog * span * 1.08;
      const d = (x - waveX) / 26;
      pulseLift = Math.max(pulseLift, Math.exp(-d * d) * (1 - prog * 0.7));
    }

    const amp = baseAmp * (1 + pluck * 0.85 + pulseLift * 0.9) + (pluck * 0.08 + pulseLift * 0.12) * h;
    const pxH = Math.max(2, Math.min(Math.round(h * 0.44), Math.round(amp / 2) * 2));
    const isBlue = pluck > 0.28 || pulseLift > 0.25 || (u > 0.12 && hash2(x, 11) > 0.28);
    ctx.fillStyle = pulseLift > 0.55 ? ORCHID : isBlue ? KLEIN : INK;
    ctx.globalAlpha = clamp(0.52 + env * 0.45 + pluck * 0.35 + pulseLift * 0.35, 0, 1);
    ctx.fillRect(x, cy - pxH, 2, pxH * 2);

    // Crisp ASCII vertical impulse glyphs on strongest crests & outer tapers
    if (amp > h * 0.13 && x % 9 === 0) {
      ctx.fillStyle = pulseLift > 0.45 ? ORCHID : isBlue ? KLEIN : INK;
      ctx.globalAlpha = clamp(0.72 + pluck * 0.25, 0, 1);
      ctx.font = `400 10.5px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(amp > h * 0.22 ? '│' : '┆', x + 1, cy - pxH - 9);
      ctx.fillText(':', x + 1, cy + pxH + 8);
    }
  }
  ctx.globalAlpha = 1;

  // Sparse wind-drifting pixel + ASCII dust rising from the impulse crest
  const dustGlyphs = ['·', ':', '+', '◦'];
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 40; i += 1) {
    const seed = hash2(i * 17, 31);
    const drift = (t * (0.14 + seed * 0.12) + seed * 4.3) % 1;
    const px = Math.round(xStart + span * (0.10 + hash2(i, 7) * 0.34) - drift * w * 0.10);
    const py = Math.round(cy - (0.06 + drift * 0.40) * h + Math.sin(drift * 6 + i) * 8);
    if (px < 4 || py < 6) continue;
    ctx.fillStyle = i % 5 === 0 ? ORCHID : KLEIN;
    ctx.globalAlpha = (1 - drift) * 0.78;
    if (i % 3 === 0) {
      ctx.fillText(dustGlyphs[i % dustGlyphs.length], px, py);
    } else {
      ctx.fillRect(px, py, 2, 2);
    }
  }

  // Update & draw plucked sparks
  for (let i = st.sparks.length - 1; i >= 0; i -= 1) {
    const sp = st.sparks[i];
    sp.life += io.dt;
    if (sp.life >= sp.maxLife) {
      st.sparks.splice(i, 1);
      continue;
    }
    sp.x += sp.vx * io.dt;
    sp.y += sp.vy * io.dt;
    sp.vy *= Math.exp(-io.dt * 2.2);
    const a = (1 - sp.life / sp.maxLife) * 0.9;
    ctx.fillStyle = sp.orchid ? ORCHID : KLEIN;
    ctx.globalAlpha = a;
    ctx.fillText(sp.ch, Math.round(sp.x), Math.round(sp.y));
  }
  ctx.globalAlpha = 1;

  // Braided 3-strand sine ribbons: heard / read / saw with woven ASCII wave ticks
  const strands = [
    { name: 'heard', color: KLEIN, freq: 3.1, phase: 0.0, amp: 0.115, alpha: 0.92, ch: '~', lx: 0.56, ly: -0.19 },
    { name: 'read', color: INK, freq: 2.6, phase: 2.05, amp: 0.088, alpha: 0.78, ch: '·', lx: 0.68, ly: 0.17 },
    { name: 'saw', color: ORCHID, freq: 3.6, phase: 4.1, amp: 0.068, alpha: 0.72, ch: '◦', lx: 0.79, ly: -0.13 },
  ];

  // Detect magnetically resonated strand when hovering over right braided area or strand label
  let focusedStrand = -1;
  if (ha > 0.05 && io.x >= braidStart - 12) {
    const uPtr = clamp((io.x - braidStart) / Math.max(1, braidLen), 0, 1);
    const envPtr = Math.sin(uPtr * Math.PI) * smoothstep(0.0, 0.18, uPtr);
    let bestD = Infinity;
    for (let si = 0; si < strands.length; si += 1) {
      const s = strands[si];
      const curveY = cy + Math.sin(uPtr * Math.PI * 2 * s.freq - t * 1.45 + s.phase) * h * s.amp * envPtr;
      const dCurve = Math.abs(io.y - curveY);
      const dLabel = Math.hypot(io.x - (xStart + span * s.lx), io.y - (cy + h * s.ly)) * 0.55;
      const d = Math.min(dCurve, dLabel);
      if (d < bestD) {
        bestD = d;
        focusedStrand = si;
      }
    }
    if (bestD > 68) focusedStrand = -1;
  }

  ctx.font = `400 10px ${FONT_FAMILY}`;
  for (let si = 0; si < strands.length; si += 1) {
    const s = strands[si];
    const resAmt = focusedStrand === si ? ha : 0;
    const dimAmt = focusedStrand >= 0 && focusedStrand !== si ? ha * 0.45 : 0;
    const strandAmp = s.amp * (1 + resAmt * 0.28);

    ctx.fillStyle = s.color;
    ctx.globalAlpha = clamp(s.alpha * (1 - dimAmt) + resAmt * 0.12, 0.22, 1);
    for (let dx = 0; dx <= braidLen; dx += 2) {
      const u = dx / braidLen;
      const env = Math.sin(u * Math.PI) * smoothstep(0.0, 0.18, u);
      const bx = braidStart + dx;

      // Magnetic attraction toward pointer on focused strand
      let magPull = 0;
      if (resAmt > 0.02) {
        const pd = (bx - io.x) / 56;
        const baseY = cy + Math.sin(u * Math.PI * 2 * s.freq - t * 1.45 + s.phase) * h * strandAmp * env;
        magPull = clamp(io.y - baseY, -24, 24) * Math.exp(-pd * pd) * resAmt * 0.28;
      }

      // Acoustic wave packet ripple along strand
      let waveBump = 0;
      for (let p = 0; p < io.pulses.length; p += 1) {
        const prog = io.pulses[p].age / io.pulses[p].maxAge;
        const waveX = xStart + prog * span * 1.08;
        const wd = (bx - waveX) / 28;
        waveBump += Math.exp(-wd * wd) * (1 - prog * 0.5) * 14 * Math.sin(u * 26 - t * 6 + si);
      }

      const y = cy + Math.sin(u * Math.PI * 2 * s.freq - t * 1.45 + s.phase) * h * strandAmp * env + magPull + waveBump;
      if (dx % 36 === 18 && env > 0.35) {
        ctx.fillText(s.ch, Math.round(bx), Math.round(y));
      } else {
        const sz = resAmt > 0.35 ? 2.5 : 2;
        ctx.fillRect(Math.round(bx), Math.round(y), sz, sz);
      }
    }

    // Travelling citation glyph pulses along resonated strand
    if (resAmt > 0.05) {
      const citeGlyphs = ['·', ':', '+', '◦'];
      for (let k = 0; k < 4; k += 1) {
        const u = ((t * 0.62 + k * 0.25) % 0.88) + 0.06;
        const env = Math.sin(u * Math.PI) * smoothstep(0.0, 0.18, u);
        const bx = braidStart + u * braidLen;
        const y = cy + Math.sin(u * Math.PI * 2 * s.freq - t * 1.45 + s.phase) * h * strandAmp * env;
        ctx.fillStyle = si === 1 ? KLEIN : s.color;
        ctx.globalAlpha = resAmt * 0.95;
        ctx.fillText(citeGlyphs[k], Math.round(bx), Math.round(y) - 9);
        ctx.fillRect(Math.round(bx) - 1, Math.round(y) - 1, 3, 3);
      }
    }

    // Click wave packet crest racing along each braided strand
    for (let p = 0; p < io.pulses.length; p += 1) {
      const prog = io.pulses[p].age / io.pulses[p].maxAge;
      const waveX = xStart + prog * span * 1.08;
      if (waveX >= braidStart && waveX <= xEnd) {
        const u = (waveX - braidStart) / braidLen;
        const env = Math.sin(u * Math.PI) * smoothstep(0.0, 0.18, u);
        const y = cy + Math.sin(u * Math.PI * 2 * s.freq - t * 1.45 + s.phase) * h * strandAmp * env;
        ctx.fillStyle = si === 0 ? KLEIN : si === 2 ? ORCHID : INK;
        ctx.globalAlpha = (1 - prog * 0.65) * 0.96;
        ctx.fillText('+', Math.round(waveX), Math.round(y));
      }
    }
  }
  ctx.globalAlpha = 1;

  // Minimal inline strand labels + lone floating Klein-blue crosshair
  for (let si = 0; si < strands.length; si += 1) {
    const s = strands[si];
    const isRes = focusedStrand === si && ha > 0.05;
    const alpha = isRes ? 1 : focusedStrand >= 0 ? lerp(0.82, 0.42, ha) : si === 0 ? 0.88 : si === 1 ? 0.72 : 0.80;
    const labelText = isRes ? `${s.name} +` : s.name;
    drawMicroLabel(ctx, labelText, xStart + span * s.lx, cy + h * s.ly, isRes && si === 1 ? KLEIN : s.color, 'center', alpha);
  }

  drawCrosshair(ctx, w * 0.92, cy + h * 0.06, 6, KLEIN, 0.85);
  drawCrosshair(ctx, w * 0.12, h * 0.18, 4, MIST, 0.55);
}

/* ============================================================================
   02 · FLUTED GLASS — Bayer-Dithered Optical Reed Refraction of a 4-Point Star
   ============================================================================ */
function drawFlutedGlassArt(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cell = 3;
  const flutes = 12;
  const x0 = Math.round(w * 0.12);
  const x1 = Math.round(w * 0.88);
  const y0 = Math.round(h * 0.12);
  const y1 = Math.round(h * 0.88);
  const boxW = x1 - x0;
  const boxH = y1 - y0;
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (typeof st.starOffX !== 'number') {
    st.starOffX = 0;
    st.starOffY = 0;
  }
  const targetOffX = ha > 0.002 ? clamp((io.x - cx) / (boxW * 0.5), -0.82, 0.82) * 0.42 * ha : 0;
  const targetOffY = ha > 0.002 ? clamp((io.y - cy) / (boxH * 0.5), -0.82, 0.82) * 0.65 * ha : 0;
  const follow = 1 - Math.exp(-io.dt * 11);
  st.starOffX += (targetOffX - st.starOffX) * follow;
  st.starOffY += (targetOffY - st.starOffY) * follow;
  if (ha === 0 && Math.abs(st.starOffX) < 0.001) st.starOffX = 0;
  if (ha === 0 && Math.abs(st.starOffY) < 0.001) st.starOffY = 0;

  for (let y = y0; y < y1; y += cell) {
    const gy = Math.floor(y / cell);
    const vNorm = (y - cy) / (boxH * 0.5);
    for (let x = x0; x < x1; x += cell) {
      const gx = Math.floor(x / cell);
      const uNorm = (x - x0) / boxW;

      // Click lateral reed flute frequency/phase wave
      let pulseShift = 0;
      let pulseEnergy = 0;
      for (let p = 0; p < io.pulses.length; p += 1) {
        const pl = io.pulses[p];
        const prog = pl.age / pl.maxAge;
        const originU = clamp((pl.x - x0) / boxW, 0, 1);
        const distU = Math.abs(uNorm - originU);
        const front = prog * 1.15;
        const env = Math.exp(-Math.pow((distU - front) / 0.14, 2)) * (1 - prog);
        pulseShift += Math.sin((distU - front) * 26) * 0.34 * env;
        pulseEnergy = Math.max(pulseEnergy, env);
      }

      // S-curve flute coordinate + distinct cylindrical reed lens gap
      const sWave = 0.028 * Math.sin(vNorm * 2.9 + 0.4 + pulseShift * 1.6);
      const phase = (uNorm + sWave) * flutes + pulseShift * 0.55;
      const frac = phase - Math.floor(phase);
      const reedHighlightGap = smoothstep(0.0, 0.11, frac) * smoothstep(1.0, 0.90, frac);
      const reedRefract = Math.sin((frac - 0.5) * Math.PI) * (0.19 + pulseEnergy * 0.12 + ha * 0.04);

      // Refracted sampling coordinate into pointer-guided 4-point astroid star field
      const sx = (uNorm - 0.5 - st.starOffX + reedRefract + Math.sin(t * 0.55) * 0.035) * 2.35;
      const sy = (vNorm - st.starOffY) * 1.48 + Math.cos(t * 0.42 + Math.floor(phase) * 0.42) * 0.08;

      // Astroid star distance: |x|^0.54 + |y|^0.54
      const astroid = Math.pow(Math.abs(sx) + 0.001, 0.54) + Math.pow(Math.abs(sy) + 0.001, 0.54);
      const radial = Math.hypot(sx * 0.85, sy * 0.95);
      const intensity = clamp(
        Math.exp(-astroid * 1.85) * (1.32 + pulseEnergy * 0.32 + ha * 0.14) +
          Math.exp(-radial * radial * 2.1) * 0.28,
        0,
        1,
      );

      const edgeFade = smoothstep(0.0, 0.14, uNorm) * smoothstep(1.0, 0.86, uNorm) *
        smoothstep(0.0, 0.14, (y - y0) / boxH) * smoothstep(1.0, 0.86, (y - y0) / boxH);
      const val = intensity * edgeFade * (0.28 + 0.72 * reedHighlightGap);

      if (val > 0.07 && val > bayer(gx, gy)) {
        const isOrchid = (frac > (0.76 - ha * 0.10 - pulseEnergy * 0.14) && val > 0.20 && val < 0.72) || (pulseEnergy > 0.5 && frac > 0.62);
        const isKlein = val > 0.34 || frac < (0.26 + ha * 0.06);
        ctx.fillStyle = isOrchid ? ORCHID : isKlein ? KLEIN : INK;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  }

  // Legible JetBrains Mono optical flute seam columns (│ ┆ : ·) following the S-curve flutes
  ctx.font = `400 11px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let f = 0; f <= flutes; f += 1) {
    const u = f / flutes;
    const x = Math.round(x0 + u * boxW);
    const centerWeight = 1 - Math.abs(u - 0.5) * 1.65;
    const ptrProximity = ha > 0.01 ? Math.exp(-Math.pow((x - io.x) / (boxW / flutes * 1.6), 2)) * ha : 0;

    let pulseGlow = 0;
    for (let p = 0; p < io.pulses.length; p += 1) {
      const pl = io.pulses[p];
      const prog = pl.age / pl.maxAge;
      const originU = clamp((pl.x - x0) / boxW, 0, 1);
      const env = Math.exp(-Math.pow((Math.abs(u - originU) - prog * 1.15) / 0.12, 2)) * (1 - prog);
      pulseGlow = Math.max(pulseGlow, env);
    }

    for (let y = y0 + 12; y < y1 - 10; y += 16) {
      const vNorm = (y - cy) / (boxH * 0.5);
      const sway = Math.round(Math.sin(vNorm * 2.9 + 0.4 + pulseGlow * 1.8) * -boxW * (0.028 + pulseGlow * 0.012));
      const vFade = 1 - Math.abs(vNorm) * 0.65;
      const alpha = clamp(0.18 + Math.max(0, centerWeight) * 0.44 + ptrProximity * 0.34 + pulseGlow * 0.42, 0.16, 0.92) * vFade;
      if (alpha < 0.14) continue;
      ctx.fillStyle = pulseGlow > 0.42 ? ORCHID : ptrProximity > 0.35 || f % 3 === 0 ? KLEIN : INK;
      ctx.globalAlpha = alpha;
      const glyph = Math.abs(vNorm) < 0.42 ? '│' : f % 2 === 0 ? '┆' : ':';
      ctx.fillText(glyph, x + sway, y);
    }
  }
  ctx.globalAlpha = 1;
  drawCrosshair(ctx, x0 + 6, y0 + 8, 4, MIST, 0.65);
  drawCrosshair(ctx, x1 - 6, y1 - 8, 4, KLEIN, 0.78);
  drawMicroLabel(ctx, 's_curve · 12 reeds', x0 + 18, y0 + 8, MIST, 'left', 0.78);
}

/* ============================================================================
   03 · IRIS — Relativistic Kerr-Schwarzschild Black Hole (Gargantua) Raytracer
   ============================================================================ */
function drawIris(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cx = w * 0.50;
  const cy = h * 0.52;
  const rShadow = Math.min(w * 0.118, h * 0.182);
  const ha = io.hoverAlpha;

  const st = io.state;
  if (!st.photons) {
    st.photons = [];
    st.dragInc = 0;
    st.velInc = 0;
  }

  // Interactive observer viewing inclination (drag or pointer Y smoothly tilts Gargantua arches)
  if (io.down && io.dragging) {
    st.dragInc = clamp(st.dragInc - io.dragDy * 0.0042, -0.34, 0.36);
    st.velInc = clamp(-io.dragDy * 0.14, -1.6, 1.6);
  } else {
    st.dragInc = clamp(st.dragInc + st.velInc * io.dt, -0.34, 0.36);
    st.velInc *= Math.pow(0.90, io.dt * 60);
    if (Math.abs(st.velInc) < 0.002) st.velInc = 0;
  }
  const hoverInc = ha > 0.01 && !io.down ? (0.5 - io.ny) * 0.15 * ha : 0;
  const inc = clamp(0.195 + st.dragInc + hoverInc, -0.26, 0.52);
  const signInc = inc >= 0 ? 1 : -1;
  const absSinInc = Math.abs(Math.sin(inc));
  const cosInc = Math.cos(inc);

  // Subtle ~11 deg astronomical camera roll for dramatic Gargantua composition
  const roll = 0.19 + (ha > 0.01 && !io.down ? (io.nx - 0.5) * 0.06 * ha : 0);
  const cosA = Math.cos(roll);
  const sinA = Math.sin(roll);

  // Normalized BH frame (u along disk major axis, v along spin axis UP) <-> screen pixels
  const bhToScreen = (u, v) => [
    cx + (u * cosA - v * sinA) * rShadow,
    cy + (-u * sinA - v * cosA) * rShadow,
  ];
  const screenToBh = (px, py) => {
    const dx = (px - cx) / rShadow;
    const dy = (py - cy) / rShadow;
    return [dx * cosA - dy * sinA, -dx * sinA - dy * cosA];
  };

  // Asymmetric Kerr D-shaped shadow boundary (a/M = 0.94): prograde left edge flattened & shifted slightly right
  const kerrShadowR = (u, v) => {
    const su = u - 0.068;
    const sx = su < 0 ? su * 1.08 : su * 0.975;
    return Math.hypot(sx, v * 1.01);
  };

  // Relativistic blackbody + Doppler plasma ramp (tonemapped so filaments & Bayer texture NEVER blow out into flat blobs!)
  const plasmaColor = (hdr) => {
    if (hdr >= 0.90) return WHITE_HOT;
    if (hdr >= 0.74) return '#FFF0BA';
    if (hdr >= 0.55) return KLEIN; // #FFD43B
    if (hdr >= 0.37) return '#FF8C1A';
    if (hdr >= 0.21) return '#CC420C';
    return '#6E1D07';
  };

  // Smooth astrophysical HDR tone-map preserving crisp Keplerian spiral texture on the bright prograde wing
  const toneMap = (rawVal, doppler) => 1.0 - Math.exp(-rawVal * doppler * 1.18);

  const computeDoppler = (u, rEq) => {
    const vOrb = Math.sqrt(1 / Math.max(1.04, rEq)) * 0.48;
    const vLos = (-u / Math.max(0.85, rEq)) * vOrb * cosInc;
    return clamp(Math.pow(1 / Math.max(0.48, 1 - vLos), 2.35), 0.38, 2.05);
  };

  const evalKeplerFilament = (rEq, phiEq) => {
    const omega = 1.55 / Math.pow(Math.max(1.0, rEq), 1.38);
    const spiral = phiEq * 3.0 - rEq * 5.6 + t * omega * 1.65;
    const f1 = 0.5 + 0.5 * Math.sin(rEq * 19.5 - phiEq * 2.0 + Math.sin(spiral) * 1.55 - t * 1.15);
    const f2 = 0.5 + 0.5 * Math.sin(spiral * 1.2 + Math.cos(rEq * 5.0) * 1.05);
    const f3 = 0.5 + 0.5 * Math.sin(rEq * 33.0 + phiEq * 4.0 - t * 2.2);
    // Crisp high-contrast plasma streaks so dark lanes between spiral filaments stay visibly textured
    return 0.18 + 0.82 * Math.pow(0.48 * f1 + 0.32 * f2 + 0.20 * f3, 1.18);
  };

  // Click spawns a vivid burst of spiraling infalling geodesic photons captured into the 1.5 r_s photon ring
  consumeNewPulses(io, (p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const baseDist = Math.max(rShadow * 1.42, Math.hypot(dx, dy));
    const baseAng = Math.atan2(dy, dx);
    const photonGlyphs = ['·', '◦', '○', '✦'];
    for (let k = 0; k < 12; k += 1) {
      const spread = (k - 5.5) * 0.085;
      const r0 = baseDist * (0.86 + (k % 3) * 0.14);
      st.photons.push({
        r: r0,
        ang: baseAng + spread,
        vr: -(22 + (k % 4) * 8),
        omega: (k % 2 === 0 ? 1 : 0.88) * (2.15 + (k % 3) * 0.45),
        age: 0,
        maxAge: 2.3 + (k % 3) * 0.45,
        glyph: photonGlyphs[k % photonGlyphs.length],
        hot: k % 3 === 0,
        trail: [],
      });
    }
    if (st.photons.length > 42) st.photons.splice(0, st.photons.length - 42);
  });

  // --------------------------------------------------------------------------
  // LAYER 1: Gravitationally Lensed Deep-Space Starfield (Einstein radial warp)
  // --------------------------------------------------------------------------
  const rEinstein = rShadow * 1.46;
  ctx.font = `400 9px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 86; i += 1) {
    const ux = (hash2(i * 13 + 7, 19) - 0.5) * w * 0.94;
    const uy = (hash2(31, i * 17 + 3) - 0.5) * h * 0.90;
    const beta = Math.hypot(ux, uy);
    const ang = Math.atan2(uy, ux);
    const thetaPlus = 0.5 * (beta + Math.sqrt(beta * beta + 4 * rEinstein * rEinstein));
    const sx = cx + Math.cos(ang) * thetaPlus;
    const sy = cy + Math.sin(ang) * thetaPlus;
    if (sx < 8 || sx > w - 8 || sy < 8 || sy > h - 8) continue;

    const [su, sv] = screenToBh(sx, sy);
    if (kerrShadowR(su, sv) < 1.12) continue;

    const nearRing = Math.exp(-Math.pow((thetaPlus - rEinstein * 1.06) / (rShadow * 0.36), 2));
    const twinkle = 0.72 + 0.28 * Math.sin(t * 1.7 + i * 2.13);
    const alpha = clamp((0.24 + hash2(i, 91) * 0.52 + nearRing * 0.34) * twinkle, 0.14, 0.92);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = nearRing > 0.42 ? '#FFE7A8' : i % 5 === 0 ? '#B7D5FA' : INK;
    if (hash2(i, 47) > 0.84) {
      ctx.fillText(nearRing > 0.48 ? '+' : '·', Math.round(sx), Math.round(sy));
    } else {
      const sz = hash2(i, 61) > 0.74 ? 2 : 1;
      ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
    }
  }
  ctx.globalAlpha = 1;

  // Subtle warm relativistic corona bloom behind the lensed halo (biased toward approaching prograde left)
  const [proX, proY] = bhToScreen(-0.85, 0.06);
  ctx.save();
  const bloom = ctx.createRadialGradient(proX, proY, rShadow * 0.25, cx, cy, rShadow * 3.55);
  bloom.addColorStop(0, 'rgba(255, 208, 66, 0.14)');
  bloom.addColorStop(0.30, 'rgba(255, 130, 22, 0.085)');
  bloom.addColorStop(0.64, 'rgba(176, 48, 10, 0.032)');
  bloom.addColorStop(1, 'rgba(6, 7, 10, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // --------------------------------------------------------------------------
  // LAYER 2: Far-Side Upper Primary Lensed Dome (n = 0), Lower Secondary
  //          Under-Lensed Arch (n = 1), & Sweeping Outer Equatorial Wings
  // --------------------------------------------------------------------------
  const cell = 2;
  const xMin = Math.max(8, Math.floor(cx - rShadow * 3.85));
  const xMax = Math.min(w - 8, Math.ceil(cx + rShadow * 3.85));
  const yMin = Math.max(8, Math.floor(cy - rShadow * 2.45));
  const yMax = Math.min(h - 8, Math.ceil(cy + rShadow * 2.15));

  const upperStretch = 1.02 + absSinInc * 0.30 * signInc;
  const lowerStretch = 0.84 - absSinInc * 0.20 * signInc;

  for (let y = yMin; y < yMax; y += cell) {
    const gy = Math.floor(y / cell);
    // Smooth canvas-edge fade so outer Bayer halo feathers seamlessly into #06070A (zero flat cutoffs!)
    const edgeY = smoothstep(8, 30, y) * smoothstep(h - 8, h - 30, y);
    for (let x = xMin; x < xMax; x += cell) {
      const gx = Math.floor(x / cell);
      const edgeX = smoothstep(8, 28, x) * smoothstep(w - 8, w - 28, x);
      const dx = (x - cx) / rShadow;
      const dy = (y - cy) / rShadow;
      const u = dx * cosA - dy * sinA;
      const v = -dx * sinA - dy * cosA;

      const rKerr = kerrShadowR(u, v);
      if (rKerr < 0.94) continue;

      let bestVal = 0;
      let bestReq = 1.5;

      // 2a. Upper primary lensed halo dome (far disk bent OVER the top of the photon sphere)
      const vTop = signInc >= 0 ? v : -v;
      if (vTop > -0.16) {
        const yArch = Math.max(0, vTop + 0.06) / Math.max(0.62, upperStretch);
        const rUpper = Math.hypot(u * 0.93, yArch);
        if (rUpper > 0.97 && rUpper < 2.48) {
          const innerRise = smoothstep(0.97, 1.07, rUpper);
          const outerFall =
            Math.exp(-Math.pow((rUpper - 1.15) / 0.56, 1.75)) * smoothstep(2.48, 2.02, rUpper);
          const hemiMask = smoothstep(-0.16, 0.26, vTop);
          const phiFar = Math.atan2(-Math.max(0.06, vTop + 0.10), u);
          const fil = evalKeplerFilament(rUpper * 1.15, phiFar);
          const upperVal = innerRise * outerFall * hemiMask * (0.28 + 0.88 * fil) * 0.96;
          if (upperVal > bestVal) {
            bestVal = upperVal;
            bestReq = rUpper;
          }
        }
      }

      // 2b. Lower secondary under-lensed arch (n = 1, far disk bent UNDERNEATH the photon sphere)
      const vBot = -vTop;
      if (vBot > -0.05) {
        const yUnder = Math.max(0, vBot + 0.03) / Math.max(0.56, lowerStretch);
        const rLower = Math.hypot(u * 1.00, yUnder);
        if (rLower > 0.97 && rLower < 1.78) {
          const innerRise = smoothstep(0.97, 1.05, rLower);
          const outerFall =
            Math.exp(-Math.pow((rLower - 1.08) / 0.30, 1.75)) * smoothstep(1.78, 1.48, rLower);
          const hemiMask = smoothstep(-0.05, 0.20, vBot);
          const phiUnder = Math.atan2(Math.max(0.06, vBot + 0.08), u);
          const fil = evalKeplerFilament(rLower * 1.38 + 0.28, phiUnder);
          const lowerVal = innerRise * outerFall * hemiMask * (0.26 + 0.82 * fil) * 0.86;
          if (lowerVal > bestVal) {
            bestVal = lowerVal;
            bestReq = rLower;
          }
        }
      }

      // 2c. Wide sweeping equatorial back-wings (extending cleanly out to ±3.65 rShadow!)
      const absU = Math.abs(u);
      if (absU > 0.90 && absU < 3.68) {
        const wingCurve = signInc * absSinInc * 0.14 * Math.sqrt(Math.max(0, 1 - (absU / 3.72) ** 2));
        const wingHalfH = 0.13 + 0.11 * Math.exp(-Math.pow((absU - 1.65) / 0.95, 2)) + absSinInc * 0.12;
        const vNorm = (v - wingCurve) / wingHalfH;
        const vEnv = Math.exp(-vNorm * vNorm * 1.45);
        if (vEnv > 0.03) {
          const rWing = Math.hypot(u, (v - wingCurve) * 2.4);
          const radEnv =
            smoothstep(0.92, 1.14, absU) *
            Math.exp(-Math.pow((absU - 1.30) / 1.42, 1.75)) *
            smoothstep(3.68, 3.02, absU);
          const phiW = Math.atan2((v - wingCurve) * 2.4, u);
          const fil = evalKeplerFilament(rWing, phiW);
          const wingVal = vEnv * radEnv * (0.26 + 0.92 * fil) * 1.05;
          if (wingVal > bestVal) {
            bestVal = wingVal;
            bestReq = rWing;
          }
        }
      }

      // 2d. Critical photon-ring radiative bloom tightly hugging shadow edge
      const photonGlow = Math.exp(-Math.pow((rKerr - 1.03) / 0.075, 2)) * 0.64;
      const combined = Math.max(bestVal, photonGlow) * edgeX * edgeY;
      if (combined < 0.045) continue;

      const doppler = computeDoppler(u, bestReq);
      const hdr = toneMap(combined, doppler);
      const ditherDensity = clamp(hdr * 1.02, 0, 0.985);

      // Only the razor-hottest inner crests fill solidly; everything else preserves crisp 4x4 Bayer texture!
      if (hdr > 0.935 || (ditherDensity > 0.06 && ditherDensity > bayer(gx, gy))) {
        ctx.fillStyle = plasmaColor(hdr);
        ctx.fillRect(x, y, cell - (hdr > 0.91 ? 0.1 : 0.35), cell - (hdr > 0.91 ? 0.1 : 0.35));
      }
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 3: Event Horizon Kerr Shadow Void + Asymmetric Critical Photon Ring
  //          (Drawn AFTER far-side arches, BEFORE foreground accretion belt!)
  // --------------------------------------------------------------------------
  const shadowSteps = 64;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= shadowSteps; i += 1) {
    const a = (i / shadowSteps) * Math.PI * 2;
    const cu = Math.cos(a);
    const sv = Math.sin(a) / 1.01;
    const su = (cu < 0 ? cu / 1.08 : cu / 0.975) + 0.068;
    const [px, py] = bhToScreen(su * 0.995, sv * 0.995);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = VOID_BG;
  ctx.fill();

  // Soft inner photon sphere bloom halo
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = 'rgba(255, 198, 72, 0.28)';
  ctx.stroke();

  // Segmented asymmetric critical photon ring (1.5 r_s): razor-white on approaching prograde left, ember on right
  const ringSegs = 48;
  for (let i = 0; i < ringSegs; i += 1) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1.15) / ringSegs) * Math.PI * 2;
    const aMid = (a0 + a1) * 0.5;
    const cu0 = Math.cos(a0);
    const sv0 = Math.sin(a0) / 1.01;
    const su0 = (cu0 < 0 ? cu0 / 1.08 : cu0 / 0.975) + 0.068;
    const cu1 = Math.cos(a1);
    const sv1 = Math.sin(a1) / 1.01;
    const su1 = (cu1 < 0 ? cu1 / 1.08 : cu1 / 0.975) + 0.068;
    const [p0x, p0y] = bhToScreen(su0 * 1.016, sv0 * 1.016);
    const [p1x, p1y] = bhToScreen(su1 * 1.016, sv1 * 1.016);

    const proWeight = clamp(-Math.cos(aMid) * 0.65 + 0.52, 0, 1);
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineWidth = 1.0 + proWeight * 1.0;
    ctx.strokeStyle = proWeight > 0.62 ? WHITE_HOT : proWeight > 0.34 ? '#FFE99D' : '#FF9624';
    ctx.globalAlpha = 0.72 + proWeight * 0.28;
    ctx.stroke();
  }
  ctx.restore();

  // --------------------------------------------------------------------------
  // LAYER 4: FOREGROUND Equatorial Accretion Disk Belt CROSSING IN FRONT OF
  //          THE BLACK HOLE SHADOW (unmistakable 3D Gargantua depth!)
  // --------------------------------------------------------------------------
  const beltSin = Math.max(0.11, absSinInc);
  const beltYMin = Math.max(8, Math.floor(cy - rShadow * 1.35));
  const beltYMax = Math.min(h - 8, Math.ceil(cy + rShadow * 1.35));

  for (let y = beltYMin; y < beltYMax; y += cell) {
    const gy = Math.floor(y / cell);
    for (let x = xMin; x < xMax; x += cell) {
      const gx = Math.floor(x / cell);
      const dx = (x - cx) / rShadow;
      const dy = (y - cy) / rShadow;
      const u = dx * cosA - dy * sinA;
      const v = -dx * sinA - dy * cosA;

      const absU = Math.abs(u);
      if (absU > 3.65) continue;

      // Signed vertical projection onto the front equatorial half (v < 0 when inc > 0)
      const vProj = -v * signInc;
      const thicknessPad = 0.11;
      if (vProj < -thicknessPad) continue;

      const zFront = Math.max(0, vProj / beltSin);
      const rFront = Math.hypot(u, zFront);

      // Exact vertical bounds of front equatorial annulus [R_in=1.12, R_out=3.62] at this u
      const rIn = 1.12;
      const rOut = 3.62;
      const zIn = absU < rIn ? Math.sqrt(rIn * rIn - absU * absU) : 0;
      const zOut = Math.sqrt(Math.max(0, rOut * rOut - absU * absU));
      const vIn = zIn * beltSin;
      const vOut = zOut * beltSin;

      const flare = 0.082 + 0.055 * Math.exp(-Math.pow((rFront - 1.52) / 0.78, 2));
      if (vProj < vIn - flare * 1.2 || vProj > vOut + flare * 1.2) continue;

      const inMask = smoothstep(vIn - flare * 1.1, vIn + flare * 0.45, vProj);
      const outMask = smoothstep(vOut + flare * 1.1, vOut - flare * 0.5, vProj);
      const centerRidge = Math.exp(
        -Math.pow((vProj - (vIn + Math.min(0.22, (vOut - vIn) * 0.30))) / Math.max(0.10, flare * 1.55), 2),
      );
      const radEnv =
        smoothstep(0.98, 1.18, rFront) *
        Math.exp(-Math.pow((rFront - 1.32) / 1.44, 1.72)) *
        smoothstep(3.64, 2.98, rFront);

      const beltMask = clamp(inMask * outMask * (0.44 + 0.68 * centerRidge), 0, 1);
      if (beltMask < 0.04 || radEnv < 0.04) continue;

      // Optically thick foreground plasma occludes the photon ring where it crosses in front
      const rKerr = kerrShadowR(u, v);
      if (rKerr < 1.16 && beltMask * radEnv > 0.22) {
        ctx.fillStyle = VOID_BG;
        ctx.fillRect(x, y, cell, cell);
      }

      const phiFront = Math.atan2(Math.max(0.04, zFront), u);
      const fil = evalKeplerFilament(rFront, phiFront);
      const doppler = computeDoppler(u, rFront);
      const rawBelt = beltMask * radEnv * (0.28 + 0.94 * fil) * 1.14;
      const hdr = toneMap(rawBelt, doppler);
      const ditherDensity = clamp(hdr * 1.03, 0, 0.985);

      if (hdr > 0.935 || (ditherDensity > 0.055 && ditherDensity > bayer(gx, gy))) {
        ctx.fillStyle = plasmaColor(hdr);
        ctx.fillRect(x, y, cell - (hdr > 0.91 ? 0.1 : 0.3), cell - (hdr > 0.91 ? 0.1 : 0.3));
      }
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 5: Crisp JetBrains Mono Micro-ASCII Density Glyphs (@W#%*+:.·)
  //          Woven organically along Keplerian foreground streamlines & arches
  // --------------------------------------------------------------------------
  const asciiRamp = '·.:+*#%W@';
  ctx.font = `400 ${w < 400 ? 8 : 8.5}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 5a. Foreground Keplerian streamline glyphs embedded squarely inside the front belt
  const frontRadii = [1.48, 1.94, 2.52, 3.12];
  for (let ri = 0; ri < frontRadii.length; ri += 1) {
    const R = frontRadii[ri];
    const count = 18 + ri * 6;
    const omega = 0.62 / Math.pow(R, 1.35);
    for (let i = 0; i < count; i += 1) {
      const frac = ((i / count) - t * omega * 0.14) % 1;
      const phi = 0.06 + (frac < 0 ? frac + 1 : frac) * (Math.PI - 0.12);
      const u = R * Math.cos(phi);
      const zF = R * Math.sin(phi);
      const v = -signInc * beltSin * zF;
      const [px, py] = bhToScreen(u, v);
      if (px < 12 || px > w - 12 || py < 12 || py > h - 12) continue;

      const doppler = computeDoppler(u, R);
      const hdr = toneMap((0.92 - ri * 0.19), doppler);
      const gIdx = clamp(Math.floor(hdr * (asciiRamp.length - 1)), 0, asciiRamp.length - 1);
      ctx.fillStyle = plasmaColor(hdr);
      ctx.globalAlpha = clamp(0.36 + hdr * 0.52, 0.28, 0.90);
      ctx.fillText(asciiRamp[gIdx], Math.round(px), Math.round(py));
    }
  }

  // 5b. Upper primary lensed dome & lower secondary arch micro-ASCII glyphs
  const archSpecs = [
    { r: 1.32, stretch: upperStretch, dir: signInc, count: 22, alpha: 0.72 },
    { r: 1.72, stretch: upperStretch, dir: signInc, count: 24, alpha: 0.54 },
    { r: 1.24, stretch: lowerStretch, dir: -signInc, count: 14, alpha: 0.62 },
  ];
  for (let ai = 0; ai < archSpecs.length; ai += 1) {
    const as = archSpecs[ai];
    const omega = 0.48 / Math.pow(as.r, 1.3);
    for (let i = 0; i < as.count; i += 1) {
      const frac = ((i / as.count) + t * omega * 0.10) % 1;
      const phi = 0.14 + frac * (Math.PI - 0.28);
      const u = (as.r / 0.95) * Math.cos(phi);
      const v = as.dir * as.r * Math.max(0.56, as.stretch) * Math.sin(phi);
      const [px, py] = bhToScreen(u, v);
      if (px < 12 || px > w - 12 || py < 12 || py > h - 12) continue;

      const doppler = computeDoppler(u, as.r);
      const hdr = toneMap(ai === 0 ? 0.80 : ai === 2 ? 0.68 : 0.54, doppler);
      const gIdx = clamp(Math.floor(hdr * (asciiRamp.length - 1)), 0, asciiRamp.length - 1);
      ctx.fillStyle = plasmaColor(hdr);
      ctx.globalAlpha = clamp(as.alpha * (0.52 + 0.48 * Math.sin(phi)), 0.24, 0.84);
      ctx.fillText(asciiRamp[gIdx], Math.round(px), Math.round(py));
    }
  }
  ctx.globalAlpha = 1;

  // --------------------------------------------------------------------------
  // LAYER 6: Direct Manipulation — Curved RK4 Null-Geodesic Light Rays +
  //          Primary/Secondary Einstein Arcs + Captured Infalling Photons
  // --------------------------------------------------------------------------
  if (ha > 0.02) {
    const sdx = io.x - cx;
    const sdy = io.y - cy;
    const beta = Math.hypot(sdx, sdy);
    const srcAng = Math.atan2(sdy, sdx);

    // Trace 5 curved RK4 null-geodesic light rays launched from cursor around the photon sphere
    const rs = rShadow * 0.66; // Schwarzschild radius (photon sphere at 1.5 r_s ~ rShadow)
    const dirToBhX = -sdx / Math.max(1, beta);
    const dirToBhY = -sdy / Math.max(1, beta);
    const perpX = -dirToBhY;
    const perpY = dirToBhX;
    const fanAngles = [-0.52, -0.28, -0.11, 0.16, 0.40];

    ctx.save();
    for (let fi = 0; fi < fanAngles.length; fi += 1) {
      const aOff = fanAngles[fi];
      const ca = Math.cos(aOff);
      const sa = Math.sin(aOff);
      let rx = io.x - cx;
      let ry = io.y - cy;
      let vx = (dirToBhX * ca + perpX * sa) * 1.0;
      let vy = (dirToBhY * ca + perpY * sa) * 1.0;
      const L = rx * vy - ry * vx; // Specific angular momentum (impact parameter b)
      const L2 = L * L;

      // Exact relativistic null-geodesic acceleration: d^2 r / dlambda^2 = -1.5 * r_s * L^2 * r / |r|^5
      const accel = (px, py) => {
        const r2 = px * px + py * py;
        const r5 = Math.pow(Math.max(rs * rs * 0.4, r2), 2.5);
        const f = (-1.5 * rs * L2) / r5;
        return [px * f, py * f];
      };

      const stepH = Math.max(3.4, rShadow * 0.068);
      ctx.beginPath();
      ctx.moveTo(cx + rx, cy + ry);
      let captured = false;

      for (let step = 0; step < 66; step += 1) {
        const rCur = Math.hypot(rx, ry);
        if (rCur < rShadow * 0.96) {
          captured = true;
          break;
        }
        if (rCur > Math.max(w, h) * 0.95 && step > 10) break;

        // 4th-order Runge-Kutta (RK4) integration step
        const [a1x, a1y] = accel(rx, ry);
        const k1rx = vx;
        const k1ry = vy;
        const k1vx = a1x;
        const k1vy = a1y;

        const r2x = rx + 0.5 * stepH * k1rx;
        const r2y = ry + 0.5 * stepH * k1ry;
        const v2x = vx + 0.5 * stepH * k1vx;
        const v2y = vy + 0.5 * stepH * k1vy;
        const [a2x, a2y] = accel(r2x, r2y);

        const r3x = rx + 0.5 * stepH * v2x;
        const r3y = ry + 0.5 * stepH * v2y;
        const v3x = vx + 0.5 * stepH * a2x;
        const v3y = vy + 0.5 * stepH * a2y;
        const [a3x, a3y] = accel(r3x, r3y);

        const r4x = rx + stepH * v3x;
        const r4y = ry + stepH * v3y;
        const v4x = vx + stepH * a3x;
        const v4y = vy + stepH * a3y;
        const [a4x, a4y] = accel(r4x, r4y);

        rx += (stepH / 6) * (k1rx + 2 * v2x + 2 * v3x + v4x);
        ry += (stepH / 6) * (k1ry + 2 * v2y + 2 * v3y + v4y);
        vx += (stepH / 6) * (k1vx + 2 * a2x + 2 * a3x + a4x);
        vy += (stepH / 6) * (k1vy + 2 * a2y + 2 * a3y + a4y);

        // Renormalize null ray direction gently for crisp visual tracing
        const vn = Math.hypot(vx, vy) || 1;
        vx /= vn;
        vy /= vn;

        ctx.lineTo(cx + rx, cy + ry);
      }

      ctx.lineWidth = captured ? 1.25 : 1.0;
      ctx.strokeStyle = captured ? ORCHID : fi % 2 === 0 ? KLEIN : '#FFF0BA';
      ctx.globalAlpha = ha * (captured ? 0.68 : 0.44);
      ctx.setLineDash(captured ? [] : [3, 4]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Primary & inverted secondary Einstein-lensed starlight arcs from cursor source
    const rE = rShadow * 1.38;
    const thetaPlus = 0.5 * (beta + Math.sqrt(beta * beta + 4 * rE * rE));
    const thetaMinus = Math.max(rShadow * 1.09, 0.5 * (Math.sqrt(beta * beta + 4 * rE * rE) - beta));
    const arcSpan = clamp((rE / Math.max(rShadow * 0.48, beta)) * 0.68, 0.22, 1.28);

    ctx.strokeStyle = KLEIN;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = ha * 0.72;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(Math.min(w, h) * 0.46, thetaPlus), srcAng - arcSpan * 0.42, srcAng + arcSpan * 0.42);
    ctx.stroke();

    const oppAng = srcAng + Math.PI;
    ctx.strokeStyle = ORCHID;
    ctx.lineWidth = 1.65;
    ctx.globalAlpha = ha * 0.84;
    ctx.beginPath();
    ctx.arc(cx, cy, thetaMinus, oppAng - arcSpan * 0.58, oppAng + arcSpan * 0.58);
    ctx.stroke();

    if (beta > rShadow * 1.02) {
      ctx.fillStyle = WHITE_HOT;
      ctx.globalAlpha = ha * 0.94;
      ctx.font = `400 12px ${FONT_FAMILY}`;
      ctx.fillText('✦', Math.round(io.x), Math.round(io.y));
      drawCrosshair(ctx, io.x, io.y, 7, KLEIN, ha * 0.46);
    }
    ctx.restore();
  }

  // Integrate & render click-launched infalling geodesic photons (· ◦ ○ ✦) captured into the photon ring
  if (st.photons.length > 0) {
    ctx.font = `400 11px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const rPhoton = rShadow * 1.06;
    for (let i = st.photons.length - 1; i >= 0; i -= 1) {
      const ph = st.photons[i];
      ph.age += io.dt;
      if (ph.age >= ph.maxAge || ph.r < rShadow * 0.96) {
        st.photons.splice(i, 1);
        continue;
      }
      const invR = clamp((rShadow * 2.15) / Math.max(rPhoton, ph.r), 0.72, 3.8);
      ph.vr += -38 * invR * invR * io.dt;
      ph.r += ph.vr * io.dt * 0.56;
      ph.ang += ph.omega * invR * io.dt;

      const px = cx + Math.cos(ph.ang) * ph.r;
      const py = cy + Math.sin(ph.ang) * ph.r;
      ph.trail.push([px, py]);
      if (ph.trail.length > 15) ph.trail.shift();

      const lifeFade = smoothstep(0, 0.08, ph.age) * (1 - smoothstep(ph.maxAge - 0.35, ph.maxAge, ph.age));
      for (let ti = 0; ti < ph.trail.length; ti += 1) {
        const tf = (ti + 1) / ph.trail.length;
        ctx.fillStyle = ph.hot ? WHITE_HOT : KLEIN;
        ctx.globalAlpha = tf * lifeFade * 0.72;
        ctx.fillRect(Math.round(ph.trail[ti][0]), Math.round(ph.trail[ti][1]), 2, 2);
      }
      ctx.fillStyle = ph.r < rShadow * 1.4 ? WHITE_HOT : ph.hot ? ORCHID : KLEIN;
      ctx.globalAlpha = lifeFade * 0.96;
      ctx.fillText(ph.glyph, Math.round(px), Math.round(py));
    }
    ctx.globalAlpha = 1;
  }

  // --------------------------------------------------------------------------
  // LAYER 7: Clean Minimal JetBrains Mono Scientific Telemetry Annotations
  // --------------------------------------------------------------------------
  const thetaDeg = Math.round(90 - (inc * 180) / Math.PI);
  drawMicroLabel(ctx, 'kerr-schild · rk4 · a/M 0.94', 12, 14, MIST, 'left', 0.84);
  drawMicroLabel(ctx, `θ_obs ${thetaDeg}° · I ∝ δ⁴`, w - 12, h - 13, MIST, 'right', 0.78);

  // Subtle leader ticks extending cleanly into dark obsidian space (never overlapping bright halo!)
  const [prStartX, prStartY] = bhToScreen(0.76, 0.78);
  const [prEndX, prEndY] = bhToScreen(1.88, 1.68);
  const [rsStartX, rsStartY] = bhToScreen(0.56, -0.78);
  const [rsEndX, rsEndY] = bhToScreen(1.55, -1.42);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 212, 59, 0.46)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(prStartX, prStartY);
  ctx.lineTo(prEndX, prEndY);
  ctx.lineTo(Math.min(w - 10, prEndX + 14), prEndY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(234, 239, 248, 0.32)';
  ctx.beginPath();
  ctx.moveTo(rsStartX, rsStartY);
  ctx.lineTo(rsEndX, rsEndY);
  ctx.lineTo(Math.min(w - 10, rsEndX + 10), rsEndY);
  ctx.stroke();
  ctx.restore();

  drawMicroLabel(
    ctx,
    w < 390 ? '1.5 r_s' : '1.5 r_s · photon ring',
    Math.min(w - 10, prEndX + 18),
    prEndY,
    KLEIN,
    'left',
    0.9,
  );
  drawMicroLabel(ctx, 'r_s', Math.min(w - 10, rsEndX + 14), rsEndY, MIST, 'left', 0.84);
}

/* ============================================================================
   04 · DESIGN CANVAS — Infinite DOM Stage & Orca MCP Visual Grounding Studio
   ============================================================================ */
function drawDesignCanvasArt(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const compact = w < 430;
  const padX = Math.round(w * 0.035);
  const padY = Math.round(h * 0.06);
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const ha = io.hoverAlpha;

  const yHdr = padY + 6;
  const yStage = padY + 24;
  const hStage = Math.max(110, innerH - 28);

  const stageX = padX;
  const stageW = Math.round(innerW * (compact ? 0.61 : 0.66));
  const divX = stageX + stageW + (compact ? 6 : 10);
  const sideX = divX + (compact ? 8 : 12);
  const sideW = Math.max(76, padX + innerW - sideX);

  const st = io.state;
  if (typeof st.mqOffX !== 'number') {
    st.mqOffX = 0;
    st.mqOffY = 0;
    st.draggingMarquee = false;
    st.userPins = [];
    st.pinSeq = 3;
    st.lastDroppedAt = -99;
  }

  // Artboard A (Desktop 1440x900) & Artboard B (Mobile 390x844) geometry inside spatial stage
  const abA = {
    x: Math.round(stageX + stageW * 0.09),
    y: Math.round(yStage + hStage * 0.16),
    w: Math.round(stageW * 0.56),
    h: Math.round(hStage * 0.58),
    title: compact ? 'hero · 1440' : 'artboard · hero-desktop [1440×900]',
  };
  const abB = {
    x: Math.round(stageX + stageW * 0.69),
    y: Math.round(yStage + hStage * 0.28),
    w: Math.round(stageW * 0.25),
    h: Math.round(hStage * 0.58),
    title: compact ? 'mob · 390' : 'mobile [390×844]',
  };

  // Concrete DOM element boxes inside Artboard A & B
  const domNodes = [
    {
      id: '01',
      selector: '<canvas.hero>',
      shortSel: '<hero>',
      note: 'grounded · 12px',
      shortNote: 'grounded',
      x: abA.x + 8,
      y: abA.y + 8,
      w: abA.w - 16,
      h: Math.round(abA.h * 0.28),
      color: KLEIN,
    },
    {
      id: '02',
      selector: '.cta-row',
      shortSel: '.cta-row',
      note: '24px gap · ok',
      shortNote: '24px gap',
      x: abA.x + Math.round(abA.w * 0.16),
      y: abA.y + Math.round(abA.h * 0.44),
      w: Math.round(abA.w * 0.68),
      h: Math.round(abA.h * 0.15),
      color: INK,
    },
    {
      id: '03',
      selector: '@mobile.card',
      shortSel: '@mobile',
      note: 'aligned · Δ0',
      shortNote: 'aligned',
      x: abB.x + 6,
      y: abB.y + Math.round(abB.h * 0.44),
      w: abB.w - 12,
      h: Math.round(abB.h * 0.34),
      color: ORCHID,
    },
  ];

  // Draggable solar-gold focus marquee frame (defaults snugly framing <canvas.hero> & .cta-row)
  const baseMx = abA.x + Math.round(abA.w * 0.08);
  const baseMy = abA.y + Math.round(abA.h * 0.06);
  const mw = Math.round(abA.w * 0.72);
  const mh = Math.round(abA.h * 0.56);

  if (io.down && !st.draggingMarquee && io.dragging) {
    const curMx = baseMx + st.mqOffX;
    const curMy = baseMy + st.mqOffY;
    if (
      io.x >= curMx - 24 &&
      io.x <= curMx + mw + 24 &&
      io.y >= curMy - 24 &&
      io.y <= curMy + mh + 24
    ) {
      st.draggingMarquee = true;
    }
  }
  if (!io.down) st.draggingMarquee = false;
  if (st.draggingMarquee && io.dragging) {
    const minOffX = stageX + 12 - baseMx;
    const maxOffX = stageX + stageW - mw - 8 - baseMx;
    const minOffY = yStage + 18 - baseMy;
    const maxOffY = yStage + hStage - mh - 8 - baseMy;
    st.mqOffX = clamp(st.mqOffX + io.dragDx, minOffX, maxOffX);
    st.mqOffY = clamp(st.mqOffY + io.dragDy, minOffY, maxOffY);
  }

  const mx = Math.round(baseMx + st.mqOffX);
  const my = Math.round(baseMy + st.mqOffY);

  // Click anywhere inside the spatial stage to drop a new numbered review pin (#04, #05...)
  consumeNewPulses(io, (p) => {
    st.pinSeq += 1;
    const px = clamp(p.x, stageX + 20, stageX + stageW - 18);
    const py = clamp(p.y, yStage + 22, yStage + hStage - 14);
    const insideA = px >= abA.x && px <= abA.x + abA.w && py >= abA.y && py <= abA.y + abA.h;
    const insideB = px >= abB.x && px <= abB.x + abB.w && py >= abB.y && py <= abB.y + abB.h;
    const tag = insideA ? 'hero.node' : insideB ? 'mobile.node' : `stage(${Math.round(px - stageX)},${Math.round(py - yStage)})`;
    st.userPins.push({
      rx: (px - stageX) / stageW,
      ry: (py - yStage) / hStage,
      num: String(st.pinSeq).padStart(2, '0'),
      selector: tag,
      shortSel: insideA ? 'hero.pin' : insideB ? 'mob.pin' : `pin.${st.pinSeq}`,
      note: 'mcp · pinned',
      shortNote: 'pinned',
      color: st.pinSeq % 2 === 0 ? KLEIN : ORCHID,
      bornAt: t,
    });
    st.lastDroppedAt = t;
    if (st.userPins.length > 2) st.userPins.shift();
  });

  // --------------------------------------------------------------------------
  // 1. Borderless Studio Header Bar
  // --------------------------------------------------------------------------
  ctx.font = `400 ${compact ? 9.5 : 10.5}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  const hdrTitle = compact ? '////// design-canvas' : '//////  design-canvas · infinite dom';
  ctx.fillText(hdrTitle, stageX, yHdr);

  const hdrTitleW = ctx.measureText(hdrTitle).width;
  const statusStr = compact ? 'orca mcp ●' : 'orca mcp · focus_session ●';
  const statusW = ctx.measureText(statusStr).width;
  ctx.fillStyle = MIST;
  ctx.globalAlpha = 0.42;
  for (let dx = stageX + hdrTitleW + 12; dx < padX + innerW - statusW - 12; dx += 8) {
    ctx.fillText('·', dx, yHdr);
  }
  ctx.globalAlpha = 0.92;
  ctx.textAlign = 'right';
  ctx.fillStyle = MIST;
  const statusBase = statusStr.slice(0, -1);
  ctx.fillText(statusBase, padX + innerW - 10, yHdr);
  ctx.fillStyle = KLEIN;
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3.1);
  ctx.fillText('●', padX + innerW, yHdr);
  ctx.globalAlpha = 1;

  // --------------------------------------------------------------------------
  // 2. Spatial Coordinate Rulers & Responsive Dot-Matrix Grid (Left Stage)
  // --------------------------------------------------------------------------
  drawRulerTicks(ctx, stageX + 16, yStage, stageW - 22, 16, false, MIST, 0.38);
  drawRulerTicks(ctx, stageX, yStage + 12, hStage - 16, 12, true, MIST, 0.34);
  const rulerMarks = ['-120', '0', '+120', '+240'];
  for (let i = 0; i < rulerMarks.length; i += 1) {
    const rx = stageX + 22 + (i / (rulerMarks.length - 1)) * (stageW - 40);
    drawMicroLabel(ctx, rulerMarks[i], rx, yStage + 12, MIST, 'center', 0.52);
  }

  // Subtle '+' / '·' spatial registration matrix illuminating near pointer or marquee
  const gCols = compact ? 6 : 8;
  const gRows = 5;
  for (let r = 0; r < gRows; r += 1) {
    for (let c = 0; c < gCols; c += 1) {
      const gx = stageX + 18 + ((stageW - 28) / (gCols - 1)) * c;
      const gy = yStage + 24 + ((hStage - 32) / (gRows - 1)) * r;
      const dPtr = ha > 0.02 ? Math.exp(-Math.pow(Math.hypot(gx - io.x, gy - io.y) / 62, 2)) * ha : 0;
      if ((r + c) % 2 === 0) {
        drawCrosshair(ctx, gx, gy, dPtr > 0.35 ? 3 : 2, dPtr > 0.35 ? KLEIN : MIST, 0.24 + dPtr * 0.55);
      } else {
        ctx.fillStyle = dPtr > 0.35 ? KLEIN : MIST;
        ctx.globalAlpha = 0.24 + dPtr * 0.45;
        ctx.fillRect(Math.round(gx), Math.round(gy), 1, 1);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Helper to draw crisp architectural ASCII artboard frames (zero thick solid boxes)
  const drawArtboardFrame = (ab, highlighted) => {
    ctx.save();
    ctx.fillStyle = highlighted ? 'rgba(255, 212, 59, 0.035)' : 'rgba(234, 239, 248, 0.022)';
    ctx.fillRect(ab.x, ab.y, ab.w, ab.h);

    ctx.strokeStyle = highlighted ? 'rgba(255, 212, 59, 0.55)' : 'rgba(234, 239, 248, 0.24)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.strokeRect(ab.x + 0.5, ab.y + 0.5, ab.w - 1, ab.h - 1);
    ctx.setLineDash([]);

    ctx.font = `400 10px ${FONT_FAMILY}`;
    ctx.fillStyle = highlighted ? KLEIN : INK;
    ctx.globalAlpha = highlighted ? 0.95 : 0.65;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('┌', ab.x, ab.y);
    ctx.fillText('┐', ab.x + ab.w, ab.y);
    ctx.fillText('└', ab.x, ab.y + ab.h);
    ctx.fillText('┘', ab.x + ab.w, ab.y + ab.h);
    ctx.restore();

    drawMicroLabel(ctx, ab.title, ab.x + 2, ab.y - 10, highlighted ? KLEIN : MIST, 'left', highlighted ? 0.95 : 0.78);
  };

  // Detect marquee overlap against artboards & DOM nodes
  const rectsOverlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
    ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

  let overlappedNode = null;
  for (let i = 0; i < domNodes.length; i += 1) {
    const nd = domNodes[i];
    if (rectsOverlap(mx, my, mw, mh, nd.x, nd.y, nd.w, nd.h)) {
      overlappedNode = nd;
      break;
    }
  }

  const hoverAbA = ha > 0.05 && io.x >= abA.x && io.x <= abA.x + abA.w && io.y >= abA.y && io.y <= abA.y + abA.h;
  const hoverAbB = ha > 0.05 && io.x >= abB.x && io.x <= abB.x + abB.w && io.y >= abB.y && io.y <= abB.y + abB.h;

  // Delicate alignment snap rail connecting Artboard A & Artboard B baselines
  ctx.save();
  ctx.strokeStyle = 'rgba(234, 239, 248, 0.16)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(abA.x + abA.w + 4, abB.y);
  ctx.lineTo(abB.x - 4, abB.y);
  ctx.moveTo(abA.x + abA.w + 4, abA.y + abA.h);
  ctx.lineTo(abB.x - 4, abA.y + abA.h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // --------------------------------------------------------------------------
  // 3. Artboard A — Hero Desktop Wireframe (Mini Bayer Solar Dome + Cube)
  // --------------------------------------------------------------------------
  drawArtboardFrame(abA, hoverAbA || (st.draggingMarquee && overlappedNode?.id !== '03'));

  // 3a. Mini 4x4 Bayer-dithered Solar Dome inside <canvas.hero>
  const heroBox = domNodes[0];
  const domeCx = heroBox.x + heroBox.w * 0.5;
  const domeR = Math.min(heroBox.w * 0.34, heroBox.h * 0.92);
  const dCell = 2;
  for (let y = heroBox.y + 1; y < heroBox.y + heroBox.h - 1; y += dCell) {
    const gy = Math.floor(y / dCell);
    for (let x = heroBox.x + 2; x < heroBox.x + heroBox.w - 2; x += dCell) {
      const gx = Math.floor(x / dCell);
      const dx = (x - domeCx) / Math.max(8, domeR);
      const dy = (y - heroBox.y) / Math.max(8, domeR * 0.88);
      const dist = Math.hypot(dx, dy);
      const fluteMod = 0.84 + 0.16 * Math.cos(x * 0.72);
      const val = clamp((1.05 - dist) * 1.15 * fluteMod, 0, 1);
      if (val > 0.08 && val > bayer(gx, gy)) {
        ctx.fillStyle = val > 0.76 ? WHITE_HOT : val > 0.48 ? KLEIN : ORCHID;
        ctx.fillRect(x, y, dCell - 0.3, dCell - 0.3);
      }
    }
  }
  // Subtle flute vertical hairline ticks across mini solar band
  ctx.fillStyle = 'rgba(234, 239, 248, 0.14)';
  for (let fx = heroBox.x + 8; fx < heroBox.x + heroBox.w - 6; fx += 9) {
    ctx.fillRect(fx, heroBox.y, 1, heroBox.h);
  }

  // 3b. Typographic headline bar + .cta-row inside Artboard A
  const ctaBox = domNodes[1];
  const hlY = abA.y + Math.round(abA.h * 0.36);
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.82;
  const hlW = Math.round(abA.w * 0.44);
  ctx.fillRect(Math.round(abA.x + (abA.w - hlW) * 0.5), hlY, hlW, 3);
  ctx.globalAlpha = 1;

  ctx.font = `400 ${compact ? 7.5 : 8.5}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = MIST;
  ctx.globalAlpha = 0.85;
  ctx.fillText(compact ? 'gh↗ in↗ cv↗' : 'github ↗  linkedin ↗  resume ↗', Math.round(ctaBox.x + ctaBox.w * 0.5), Math.round(ctaBox.y + ctaBox.h * 0.5));
  ctx.globalAlpha = 1;

  // 3c. Mini rotating isometric 3D wireframe specimen cube inside lower Artboard A
  const specCx = abA.x + abA.w * 0.5;
  const specCy = abA.y + abA.h * 0.78;
  const specR = Math.min(abA.w * 0.15, abA.h * 0.16);
  const sYaw = t * 0.52 + 0.78;
  const sTilt = 0.54;
  const csY = Math.cos(sYaw);
  const snY = Math.sin(sYaw);
  const csT = Math.cos(sTilt);
  const snT = Math.sin(sTilt);
  const cubeV = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ].map(([vx, vy, vz]) => {
    const x1 = vx * csY + vz * snY;
    const z1 = -vx * snY + vz * csY;
    const y2 = vy * csT - z1 * snT;
    return [specCx + x1 * specR * 0.65, specCy - y2 * specR * 0.65];
  });
  const cubeE = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  ctx.save();
  ctx.strokeStyle = 'rgba(234, 239, 248, 0.36)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < cubeE.length; i += 1) {
    const [a, b] = cubeE[i];
    ctx.beginPath();
    ctx.moveTo(cubeV[a][0], cubeV[a][1]);
    ctx.lineTo(cubeV[b][0], cubeV[b][1]);
    ctx.stroke();
  }
  ctx.fillStyle = KLEIN;
  ctx.font = `400 9px ${FONT_FAMILY}`;
  ctx.fillText('✦', Math.round(specCx), Math.round(specCy));
  ctx.restore();

  // --------------------------------------------------------------------------
  // 4. Artboard B — Mobile 390x844 Wireframe Card
  // --------------------------------------------------------------------------
  drawArtboardFrame(abB, hoverAbB || (st.draggingMarquee && overlappedNode?.id === '03'));

  // Mini mobile top Bayer solar arc
  const mBandH = Math.round(abB.h * 0.16);
  for (let y = abB.y + 4; y < abB.y + 4 + mBandH; y += 2) {
    for (let x = abB.x + 5; x < abB.x + abB.w - 5; x += 2) {
      const dx = (x - (abB.x + abB.w * 0.5)) / Math.max(6, abB.w * 0.36);
      const dy = (y - (abB.y + 4)) / Math.max(6, mBandH * 0.95);
      const val = clamp(1.0 - Math.hypot(dx, dy), 0, 1);
      if (val > 0.14 && val > bayer(Math.floor(x / 2), Math.floor(y / 2))) {
        ctx.fillStyle = val > 0.58 ? KLEIN : ORCHID;
        ctx.fillRect(x, y, 1.7, 1.7);
      }
    }
  }
  // Stacked mobile wireframe rows + highlighted @mobile.card
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(abB.x + 8, abB.y + Math.round(abB.h * 0.28), Math.max(10, abB.w - 16), 2);
  ctx.fillStyle = MIST;
  ctx.fillRect(abB.x + 11, abB.y + Math.round(abB.h * 0.35), Math.max(8, abB.w - 22), 1.5);
  ctx.globalAlpha = 1;

  const mobCard = domNodes[2];
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 122, 20, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.strokeRect(mobCard.x + 0.5, mobCard.y + 0.5, mobCard.w - 1, mobCard.h - 1);
  ctx.setLineDash([]);
  ctx.fillStyle = KLEIN;
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', Math.round(mobCard.x + mobCard.w * 0.5), Math.round(mobCard.y + mobCard.h * 0.42));
  ctx.fillStyle = MIST;
  ctx.fillRect(mobCard.x + 6, Math.round(mobCard.y + mobCard.h * 0.72), Math.max(6, mobCard.w - 12), 1.5);
  ctx.restore();

  // --------------------------------------------------------------------------
  // 5. Draggable Solar-Gold Focus Marquee + Smart Δx / Δy Redline Guides
  // --------------------------------------------------------------------------
  ctx.fillStyle = KLEIN;
  ctx.globalAlpha = st.draggingMarquee ? 0.22 : 0.12;
  for (let y = my + 5; y < my + mh - 4; y += 4) {
    for (let x = mx + 5; x < mx + mw - 4; x += 4) {
      if (bayer(Math.floor(x / 4), Math.floor(y / 4)) < 0.22) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  ctx.globalAlpha = st.draggingMarquee ? 0.98 : 0.78;
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.fillStyle = KLEIN;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('┌', mx, my);
  ctx.fillText('┐', mx + mw, my);
  ctx.fillText('└', mx, my + mh);
  ctx.fillText('┘', mx + mw, my + mh);
  for (let x = mx + 10; x <= mx + mw - 10; x += 10) {
    ctx.fillText('·', x, my);
    ctx.fillText('·', x, my + mh);
  }
  for (let y = my + 10; y <= my + mh - 10; y += 10) {
    ctx.fillText('┆', mx, y);
    ctx.fillText('┆', mx + mw, y);
  }
  ctx.globalAlpha = 1;

  // Smart redline Δx / Δy guides when dragging marquee or hovering near artboards
  const showGuides = st.draggingMarquee || ha > 0.25;
  if (showGuides) {
    const refAb = mx + mw * 0.5 > abB.x - 10 ? abB : abA;
    const dxGap = Math.round(mx - refAb.x);
    const dyGap = Math.round(my - refAb.y);
    const gAlpha = st.draggingMarquee ? 0.92 : ha * 0.58;
    ctx.save();
    ctx.strokeStyle = ORCHID;
    ctx.lineWidth = 1;
    ctx.globalAlpha = gAlpha;
    // Horizontal redline between refAb left edge & marquee left edge
    if (Math.abs(dxGap) > 2) {
      const gy = Math.round(my + mh * 0.5);
      ctx.beginPath();
      ctx.moveTo(refAb.x, gy);
      ctx.lineTo(mx, gy);
      ctx.stroke();
      drawMicroLabel(ctx, `Δx ${Math.abs(dxGap)}`, (refAb.x + mx) * 0.5, gy - 8, ORCHID, 'center', gAlpha);
    }
    // Vertical redline between refAb top edge & marquee top edge
    if (Math.abs(dyGap) > 2) {
      const gx = Math.round(mx + mw * 0.5);
      ctx.beginPath();
      ctx.moveTo(gx, refAb.y);
      ctx.lineTo(gx, my);
      ctx.stroke();
      drawMicroLabel(ctx, `Δy ${Math.abs(dyGap)}`, gx + 14, (refAb.y + my) * 0.5, ORCHID, 'left', gAlpha);
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 6. Build Unified Review Pins (01, 02, 03 + user-dropped 04+) & Sidebar Rows
  // --------------------------------------------------------------------------
  const pins = [
    {
      x: heroBox.x + heroBox.w * 0.34,
      y: heroBox.y + heroBox.h * 0.54,
      num: '01',
      selector: domNodes[0].selector,
      shortSel: domNodes[0].shortSel,
      note: domNodes[0].note,
      shortNote: domNodes[0].shortNote,
      color: KLEIN,
      bornAt: -10,
      node: domNodes[0],
    },
    {
      x: ctaBox.x + ctaBox.w + 4,
      y: ctaBox.y + ctaBox.h * 0.52,
      num: '02',
      selector: domNodes[1].selector,
      shortSel: domNodes[1].shortSel,
      note: domNodes[1].note,
      shortNote: domNodes[1].shortNote,
      color: INK,
      bornAt: -10,
      node: domNodes[1],
    },
    {
      x: mobCard.x + mobCard.w * 0.52,
      y: mobCard.y + mobCard.h * 0.44,
      num: '03',
      selector: domNodes[2].selector,
      shortSel: domNodes[2].shortSel,
      note: domNodes[2].note,
      shortNote: domNodes[2].shortNote,
      color: ORCHID,
      bornAt: -10,
      node: domNodes[2],
    },
  ];
  for (let i = 0; i < st.userPins.length; i += 1) {
    const up = st.userPins[i];
    pins.push({
      x: stageX + up.rx * stageW,
      y: yStage + up.ry * hStage,
      num: up.num,
      selector: up.selector,
      shortSel: up.shortSel,
      note: up.note,
      shortNote: up.shortNote,
      color: up.color,
      bornAt: up.bornAt,
      node: null,
    });
  }

  // Vertical dotted divider separating Infinite DOM Canvas from Orca MCP Sidebar
  ctx.fillStyle = MIST;
  ctx.globalAlpha = 0.36;
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let y = yStage + 4; y < yStage + hStage - 2; y += 11) {
    ctx.fillText('┆', divX, y);
  }
  ctx.globalAlpha = 1;

  // Compute Orca MCP Sidebar row coordinates first so optical Bezier tethers land accurately!
  const sideTitleY = yStage + 8;
  const rowsTopY = yStage + (compact ? 26 : 30);
  const rowPitch = Math.min(compact ? 30 : 38, Math.floor((hStage - 54) / Math.max(3, pins.length)));

  // Determine active pin: recent user click > pointer hover on pin/sidebar > dragged marquee overlap > autonomous MCP agent cycle
  let activeIdx = Math.floor((t * 0.34) % 3);
  if (st.userPins.length > 0 && t - st.lastDroppedAt < 2.8) {
    activeIdx = pins.length - 1;
  }
  if (st.draggingMarquee && overlappedNode) {
    const idx = pins.findIndex((p) => p.num === overlappedNode.id);
    if (idx >= 0) activeIdx = idx;
  }
  if (ha > 0.08 && !st.draggingMarquee) {
    // Check hover over pins on canvas
    let bestD = 32;
    for (let i = 0; i < pins.length; i += 1) {
      const d = Math.hypot(pins[i].x - io.x, pins[i].y - io.y);
      if (d < bestD) {
        bestD = d;
        activeIdx = i;
      }
    }
    // Check hover over MCP sidebar grounding rows
    if (io.x >= sideX - 6 && io.x <= sideX + sideW + 4) {
      for (let i = 0; i < pins.length; i += 1) {
        const ry = rowsTopY + i * rowPitch;
        if (io.y >= ry - 6 && io.y <= ry + rowPitch - 4) {
          activeIdx = i;
          break;
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // 7. Borderless Orca MCP Visual Grounding Sidebar Stream (Right ~31%)
  // --------------------------------------------------------------------------
  drawMicroLabel(
    ctx,
    compact ? 'mcp · session' : 'mcp · focus_session',
    sideX,
    sideTitleY,
    KLEIN,
    'left',
    0.92,
  );
  if (!compact) {
    const pulseGlyphs = ['·', '◦', '●', '◦', '·'];
    const pIdx = Math.floor(t * 4) % pulseGlyphs.length;
    drawMicroLabel(ctx, pulseGlyphs[pIdx], sideX + sideW - 2, sideTitleY, ORCHID, 'right', 0.85);
  }

  for (let i = 0; i < pins.length; i += 1) {
    const p = pins[i];
    const isAct = i === activeIdx;
    const ry = rowsTopY + i * rowPitch;

    if (isAct) {
      // Subtle translucent highlight band (zero solid border — pure Solar Dark typography)
      ctx.fillStyle = 'rgba(255, 212, 59, 0.08)';
      ctx.fillRect(sideX - 4, ry - 7, sideW + 6, rowPitch - 5);
    }

    const headText = `${isAct ? '▸' : '·'} #${p.num} ${compact ? p.shortSel : p.selector}`;
    ctx.font = `${isAct ? '500' : '400'} ${compact ? 8.5 : 9.5}px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isAct ? WHITE_HOT : INK;
    ctx.globalAlpha = isAct ? 0.98 : 0.66;
    ctx.fillText(headText, sideX, ry + 1);

    ctx.font = `400 ${compact ? 7.5 : 8.5}px ${FONT_FAMILY}`;
    ctx.fillStyle = isAct ? p.color : MIST;
    ctx.globalAlpha = isAct ? 0.92 : 0.62;
    ctx.fillText(`  ${compact ? p.shortNote : p.note}`, sideX + 6, ry + (compact ? 11 : 13));
    ctx.globalAlpha = 1;
  }

  // Sidebar live MCP inspector tool readout at bottom
  const activePin = pins[activeIdx] || pins[0];
  const footY = yStage + hStage - 8;
  const cmdText = st.draggingMarquee
    ? `> snap(Δ${Math.round(st.mqOffX)},${Math.round(st.mqOffY)})`
    : compact
      ? `> inspect(${activePin.shortSel})`
      : `> inspect_node("${activePin.selector}")`;
  drawMicroLabel(ctx, cmdText, sideX, footY, KLEIN, 'left', 0.82);

  // --------------------------------------------------------------------------
  // 8. Animated Optical Cubic-Bezier MCP Grounding Tethers + Data Packets
  // --------------------------------------------------------------------------
  for (let i = 0; i < pins.length; i += 1) {
    const p = pins[i];
    const isAct = i === activeIdx;
    const sx = p.x;
    const sy = p.y;
    const ex = sideX - 6;
    const ey = rowsTopY + i * rowPitch + 2;
    const c1x = lerp(sx, divX, 0.72);
    const c1y = sy;
    const c2x = lerp(divX, ex, 0.35);
    const c2y = ey;

    // Dotted cubic-Bezier optical tether
    const steps = isAct ? 38 : 22;
    for (let s = 1; s < steps; s += 1) {
      const u = s / steps;
      const omt = 1 - u;
      const bx = omt * omt * omt * sx + 3 * omt * omt * u * c1x + 3 * omt * u * u * c2x + u * u * u * ex;
      const by = omt * omt * omt * sy + 3 * omt * omt * u * c1y + 3 * omt * u * u * c2y + u * u * u * ey;
      ctx.fillStyle = isAct ? p.color : MIST;
      ctx.globalAlpha = isAct ? 0.82 : 0.22;
      const sz = isAct ? 1.8 : 1.1;
      ctx.fillRect(Math.round(bx), Math.round(by), sz, sz);
    }

    // Traveling solar-gold data packet along active tether!
    if (isAct) {
      const pu = (t * 0.78 + i * 0.23) % 1;
      for (let tail = 0; tail < 5; tail += 1) {
        const u = clamp(pu - tail * 0.028, 0, 1);
        const omt = 1 - u;
        const px = omt * omt * omt * sx + 3 * omt * omt * u * c1x + 3 * omt * u * u * c2x + u * u * u * ex;
        const py = omt * omt * omt * sy + 3 * omt * omt * u * c1y + 3 * omt * u * u * c2y + u * u * u * ey;
        ctx.fillStyle = tail === 0 ? WHITE_HOT : KLEIN;
        ctx.globalAlpha = (1 - tail * 0.2) * 0.96;
        const sz = tail === 0 ? 3.5 : 2;
        ctx.fillRect(Math.round(px - sz * 0.5), Math.round(py - sz * 0.5), sz, sz);
      }
    }
  }
  ctx.globalAlpha = 1;

  // --------------------------------------------------------------------------
  // 9. Numbered Spatial Review Pins (● 01, ● 02, ● 03, ● 04...) + Radar Ping
  // --------------------------------------------------------------------------
  for (let i = 0; i < pins.length; i += 1) {
    const p = pins[i];
    const isAct = i === activeIdx;
    const px = Math.round(p.x);
    const py = Math.round(p.y);

    // Highlight pinned element node box softly when active
    if (isAct && p.node) {
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.65;
      ctx.strokeRect(p.node.x - 1.5, p.node.y - 1.5, p.node.w + 3, p.node.h + 3);
      ctx.restore();
    }

    // Expanding radar ping on newly dropped pin or gentle pulse on active pin
    const age = t - p.bornAt;
    if (age >= 0 && age < 0.95) {
      const pf = age / 0.95;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 5 + pf * 24, 0, Math.PI * 2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = (1 - pf) * 0.9;
      ctx.stroke();
      ctx.restore();
    } else if (isAct) {
      const ringP = (t * 0.85) % 1;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 5 + ringP * 11, 0, Math.PI * 2);
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = (1 - ringP) * 0.62;
      ctx.stroke();
      ctx.restore();
    }

    // Crisp obsidian backing dot so pin reads clearly over Bayer dome or wireframes
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = VOID_BG;
    ctx.fill();

    ctx.font = `500 11px ${FONT_FAMILY}`;
    ctx.fillStyle = isAct ? WHITE_HOT : p.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('●', px, py);

    // Compact dark backing behind pin number for effortless legibility
    ctx.fillStyle = 'rgba(6, 7, 10, 0.82)';
    ctx.fillRect(px + 6, py - 6, 17, 12);
    drawMicroLabel(ctx, p.num, px + 8, py, isAct ? KLEIN : p.color, 'left', isAct ? 1 : 0.88);
  }

  // --------------------------------------------------------------------------
  // 10. Autonomous mcp · agent Cursor (glides between pins at rest, locks to pointer on hover)
  // --------------------------------------------------------------------------
  const agentTarget = pins[activeIdx] || pins[0];
  const autoX = agentTarget.x + Math.cos(t * 1.15) * 10 - 12;
  const autoY = agentTarget.y + Math.sin(t * 1.35) * 7 + 12;
  const curX = Math.round(lerp(autoX, clamp(io.x, stageX + 8, stageX + stageW - 8), ha));
  const curY = Math.round(lerp(autoY, clamp(io.y, yStage + 12, yStage + hStage - 8), ha));
  drawCrosshair(ctx, curX, curY, 5, KLEIN, 0.92);
  const tagAlign = curX > stageX + stageW - 76 ? 'right' : 'left';
  const tagDx = tagAlign === 'right' ? -8 : 8;
  drawMicroLabel(
    ctx,
    ha > 0.35 ? `+ ${curX - stageX},${curY - yStage}` : 'mcp·agent',
    curX + tagDx,
    curY + 10,
    KLEIN,
    tagAlign,
    0.84,
  );
}

/* ============================================================================
   06 · MUR — Dithered Twin Mobile Silhouettes with Live Manifest Morphing
   ============================================================================ */
function drawMur(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const devH = Math.min(h * 0.72, 236);
  const devW = Math.round(devH * 0.48);
  const gap = Math.round(Math.min(w * 0.12, 64));
  const totalW = devW * 2 + gap;
  const startX = Math.round((w - totalW) * 0.5);
  const topY = Math.round((h - devH) * 0.52);
  const ha = io.hoverAlpha;

  const LAYOUT_NAMES = ['card stack', 'split sheet', 'media grid', 'timeline'];
  const st = io.state;
  if (typeof st.layoutMode !== 'number') {
    st.layoutMode = 0;
    st.morphPulse = 0;
    st.modeLabelAlpha = 0;
  }

  consumeNewPulses(io, () => {
    st.layoutMode = (st.layoutMode + 1) % LAYOUT_NAMES.length;
    st.morphPulse = 1;
    st.modeLabelAlpha = 1;
  });

  if (st.morphPulse > 0) {
    st.morphPulse = Math.max(0, st.morphPulse - io.dt * 2.4);
  }
  if (st.modeLabelAlpha > 0 && ha < 0.05) {
    st.modeLabelAlpha = Math.max(0, st.modeLabelAlpha - io.dt * 0.55);
  }

  // Synchronized component layer highlight across both devices when hovering either silhouette
  let hoveredLayer = -1;
  if (ha > 0.05 && io.y >= topY && io.y <= topY + devH && io.x >= startX - 10 && io.x <= startX + totalW + 10) {
    const relY = (io.y - (topY + 24)) / Math.max(1, devH - 36);
    if (relY < 0.42) hoveredLayer = 0;
    else if (relY < 0.62) hoveredLayer = 1;
    else if (relY < 0.80) hoveredLayer = 2;
    else hoveredLayer = 3;
  }

  const devices = [
    { x: startX, label: 'swiftui · ios', accent: KLEIN, phase: 0 },
    { x: startX + devW + gap, label: 'compose · android', accent: INK, phase: 1.8 },
  ];

  const springOffset = Math.sin(st.morphPulse * Math.PI) * 5;

  for (let d = 0; d < devices.length; d += 1) {
    const dev = devices[d];
    const x = dev.x;
    const y = topY;

    // Minimalist hairline frame + ASCII corner marks
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x + 8, y, devW - 16, 1);
    ctx.fillRect(x + 8, y + devH, devW - 16, 1);
    ctx.fillRect(x, y + 8, 1, devH - 16);
    ctx.fillRect(x + devW, y + 8, 1, devH - 16);
    ctx.globalAlpha = 0.78;
    ctx.font = `400 11px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('┌', x + 2, y + 2);
    ctx.fillText('┐', x + devW - 2, y + 2);
    ctx.fillText('└', x + 2, y + devH - 2);
    ctx.fillText('┘', x + devW - 2, y + devH - 2);
    ctx.globalAlpha = 1;

    // Notch / camera indicator
    if (d === 0) {
      ctx.fillStyle = INK;
      ctx.fillRect(Math.round(x + devW * 0.36), y + 10, Math.round(devW * 0.28), 3);
    } else {
      ctx.fillStyle = INK;
      ctx.fillRect(Math.round(x + devW * 0.48), y + 10, 3, 3);
    }

    const morph = 0.5 + 0.5 * Math.sin(t * 0.9 + dev.phase);
    const padX = 12;
    const innerW = devW - padX * 2;
    const heroY = y + 26;

    if (st.layoutMode === 0) {
      // 0: card stack (exact resting v2 layout)
      const heroH = Math.round(devH * (0.28 + 0.08 * morph) - springOffset);
      const heroActive = hoveredLayer === 0 && ha > 0.05;
      for (let py = heroY; py < heroY + heroH; py += 3) {
        for (let px = x + padX; px < x + padX + innerW; px += 3) {
          const u = (px - (x + padX)) / innerW;
          const v = (py - heroY) / heroH;
          const grad = 0.75 - v * 0.55 + Math.sin(u * 3.1 + t + d) * 0.14 + (heroActive ? 0.14 * ha : 0);
          if (grad > bayer(Math.floor(px / 3), Math.floor(py / 3))) {
            ctx.fillStyle = heroActive ? KLEIN : d === 0 && v < 0.55 ? KLEIN : INK;
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }

      const rowTop = heroY + heroH + 14;
      ctx.font = `400 10px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < 3; r += 1) {
        const ry = rowTop + r * 24;
        if (ry + 12 > y + devH - 14) break;
        const rowHot = hoveredLayer === r + 1 && ha > 0.05;
        const barW = Math.round(innerW * (0.52 + 0.24 * Math.sin(r * 1.9 + t * 0.7 + d) + (rowHot ? 0.14 * ha : 0)));
        ctx.fillStyle = rowHot ? ORCHID : r === 0 ? KLEIN : INK;
        ctx.globalAlpha = rowHot ? 1 : r === 0 ? 0.86 : 0.45;
        ctx.fillText(rowHot ? '●' : r === 0 ? '◦' : '·', x + padX, ry + 1);
        ctx.fillStyle = rowHot ? KLEIN : r === 0 ? KLEIN : INK;
        ctx.fillRect(x + padX + 12, ry, Math.min(innerW - 12, Math.max(8, barW - 12)), rowHot ? 3 : 2);
        ctx.globalAlpha = rowHot ? 0.65 : 0.28;
        ctx.fillText('── · ──', x + padX + 12, ry + 9);
      }
    } else if (st.layoutMode === 1) {
      // 1: split sheet (upper map/canvas + lower modal sheet)
      const topH = Math.round(devH * 0.34 - springOffset);
      for (let py = heroY; py < heroY + topH; py += 4) {
        for (let px = x + padX; px < x + padX + innerW; px += 4) {
          const u = (px - (x + padX)) / innerW;
          const v = (py - heroY) / topH;
          if (0.52 + 0.22 * Math.sin(u * 6 + v * 4 + t) > bayer(Math.floor(px / 4), Math.floor(py / 4))) {
            ctx.fillStyle = hoveredLayer === 0 ? KLEIN : MIST;
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }
      // Sheet grab handle + lower Bayer sheet surface
      const sheetY = heroY + topH + 8;
      ctx.fillStyle = KLEIN;
      ctx.fillRect(Math.round(x + devW * 0.38), sheetY, Math.round(devW * 0.24), 2);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(x + padX, sheetY + 6, innerW, 1);
      ctx.font = `400 10px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < 3; r += 1) {
        const ry = sheetY + 18 + r * 22;
        if (ry + 10 > y + devH - 12) break;
        const rowHot = hoveredLayer === r + 1 && ha > 0.05;
        ctx.fillStyle = rowHot ? ORCHID : r === 0 ? KLEIN : INK;
        ctx.globalAlpha = rowHot ? 1 : 0.78;
        ctx.fillText(rowHot ? '▸' : '+', x + padX, ry);
        ctx.fillStyle = rowHot || r === 0 ? KLEIN : INK;
        ctx.fillRect(x + padX + 12, ry - 1, Math.round(innerW * (0.72 - r * 0.14)), 2);
      }
    } else if (st.layoutMode === 2) {
      // 2: 2x3 Bayer media grid
      const cols = 2;
      const rows = 3;
      const cellGap = 6;
      const cw = Math.floor((innerW - cellGap) / cols);
      const ch = Math.floor((devH - 48 - cellGap * (rows - 1)) / rows);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const gx0 = x + padX + c * (cw + cellGap);
          const gy0 = heroY + r * (ch + cellGap) + Math.round(springOffset * 0.4);
          const hot = hoveredLayer === r && ha > 0.05;
          for (let py = gy0; py < gy0 + ch; py += 3) {
            for (let px = gx0; px < gx0 + cw; px += 3) {
              const u = (px - gx0) / cw;
              const v = (py - gy0) / ch;
              const dens = 0.68 - (u + v) * 0.28 + 0.12 * Math.sin(t + r + c + d);
              if (dens > bayer(Math.floor(px / 3), Math.floor(py / 3))) {
                ctx.fillStyle = hot ? ORCHID : (r + c + d) % 2 === 0 ? KLEIN : INK;
                ctx.fillRect(px, py, 2, 2);
              }
            }
          }
        }
      }
    } else {
      // 3: vertical declarative timeline
      const railX = x + padX + 6;
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(railX, heroY + 4, 1, devH - 46);
      ctx.font = `400 10px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < 4; r += 1) {
        const ry = heroY + 12 + r * 36 + Math.round(springOffset * 0.4);
        if (ry + 12 > y + devH - 12) break;
        const hot = hoveredLayer === r && ha > 0.05;
        ctx.fillStyle = hot ? ORCHID : r === 0 ? KLEIN : INK;
        ctx.globalAlpha = hot ? 1 : 0.85;
        ctx.fillText(hot ? '●' : r === 0 ? '◎' : '○', railX - 3, ry);
        ctx.fillStyle = hot || r === 0 ? KLEIN : INK;
        ctx.fillRect(railX + 12, ry - 4, Math.round(innerW * (0.64 + 0.16 * Math.sin(t + r))), 2);
        ctx.globalAlpha = 0.4;
        ctx.fillRect(railX + 12, ry + 4, Math.round(innerW * 0.46), 1);
      }
    }
    ctx.globalAlpha = 1;

    drawMicroLabel(ctx, dev.label, x + devW * 0.5, y + devH + 18, MIST, 'center', 0.85);
  }

  // Delicate flanking scan-tick rulers + synchronized layer cursor notch
  drawRulerTicks(ctx, startX - 18, topY + 6, devH - 12, 16, true, MIST, 0.5);
  drawRulerTicks(ctx, startX + totalW + 12, topY + 6, devH - 12, 16, true, KLEIN, 0.5);

  if (hoveredLayer >= 0 && ha > 0.05) {
    const notchY = topY + 24 + (hoveredLayer + 0.45) * ((devH - 36) / 4);
    ctx.fillStyle = KLEIN;
    ctx.globalAlpha = ha * 0.92;
    ctx.fillRect(startX - 20, Math.round(notchY), 10, 2);
    ctx.fillRect(startX + totalW + 10, Math.round(notchY), 10, 2);
    ctx.globalAlpha = 1;
  }

  // Transient layout manifest whisper stamp (only when layout changed or hovered on non-default)
  const labelAlpha = Math.max(st.modeLabelAlpha, st.layoutMode !== 0 ? ha * 0.85 : 0);
  if (labelAlpha > 0.03) {
    drawMicroLabel(ctx, `manifest · ${LAYOUT_NAMES[st.layoutMode]}`, w * 0.5, topY - 14, KLEIN, 'center', labelAlpha * 0.88);
  }
}

/* ============================================================================
   07 · ADROUTER — Wind-Dispersed Klein-Blue Botanical Bonsai ASCII Sculpture
   ============================================================================ */
function drawAdRouter(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cells = getDecodedCanopyCells('ADROUTER');
  const palette = CANOPY_DATA.solarPalette;

  // Sculptural dense bonsai branch arch anchored right-center, dissolving windward to the left
  const cMin = 0;
  const cMax = 152;
  const rMin = 0;
  const rMax = 44;
  const spanC = cMax - cMin;
  const spanR = rMax - rMin;

  const cellAspect = 0.62;
  const rowPx = Math.min((w * 0.66) / (spanC * cellAspect), (h * 0.68) / spanR);
  const colPx = rowPx * cellAspect;
  const drawW = spanC * colPx;
  const drawH = spanR * rowPx;
  const offX = w * 0.58 - drawW * 0.5;
  const offY = h * 0.44 - drawH * 0.5;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (!st.petals) {
    st.petals = [];
    st.disturbed = new Map();
  }

  // Decay cell regrow cooldowns cleanly
  if (st.disturbed.size > 0) {
    for (const [key, val] of st.disturbed.entries()) {
      const next = val - io.dt / 1.15;
      if (next <= 0.01) st.disturbed.delete(key);
      else st.disturbed.set(key, next);
    }
  }

  // Click sends a joyful radial breeze gust through the crown dislodging letter-petals
  consumeNewPulses(io, (p) => {
    const letters = 'ADROUTER';
    for (let k = 0; k < 44; k += 1) {
      const ang = (k / 44) * Math.PI * 2 + hash2(k, Math.floor(t * 30)) * 0.3;
      const spd = 75 + hash2(k * 7, 13) * 165;
      const jitterR = hash2(k * 3, 29) * 32;
      st.petals.push({
        x: p.x + Math.cos(ang) * jitterR,
        y: p.y + Math.sin(ang) * jitterR,
        vx: Math.cos(ang) * spd - 68,
        vy: Math.sin(ang) * spd * 0.72 - 20,
        ch: letters[k % letters.length],
        color: k % 3 === 0 ? ORCHID : KLEIN,
        life: 0,
        maxLife: 1.25 + hash2(k, 71) * 0.85,
        spin: (hash2(k, 17) - 0.5) * 4,
      });
    }
    if (st.petals.length > 140) st.petals.splice(0, st.petals.length - 140);
  });

  ctx.font = `600 ${Math.max(5.5, rowPx * 1.06).toFixed(2)}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const windRadius = 48;
  const windRadius2 = windRadius * windRadius;
  let spawnedThisFrame = 0;

  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    if (cell.c < cMin || cell.c >= cMax || cell.r < rMin || cell.r >= rMax) continue;
    const u = (cell.c - cMin) / spanC;
    const v = (cell.r - rMin) / spanR;

    // Soft organic crown contour so top/right canopy edges never look cropped flat
    const archTrim = Math.pow(Math.max(0, u - 0.45) / 0.55, 1.8) * 0.24;
    if (v < archTrim && hash2(cell.c, cell.r + 7) > 0.25) continue;
    if (u > 0.88 && hash2(cell.c * 5, cell.r) > (1 - u) * 7.5) continue;

    // Cohesive bonsai crown on the right/bottom; organic wind dispersion along upper-left edge
    const windZone = clamp((0.36 - u) * 2.1 + (0.34 - v) * 0.55, 0, 1);
    let x = offX + (cell.c - cMin) * colPx;
    let y = offY + (cell.r - rMin) * rowPx;
    let alpha = 0.94;

    if (windZone > 0.12) {
      const hVal = hash2(cell.c, cell.r);
      const drift = ((t * 0.22 + hVal) % 1) * windZone;
      x -= drift * w * 0.22;
      y -= drift * h * 0.10 + Math.sin(t * 1.4 + hVal * 6.28) * 3.5 * windZone;
      alpha *= clamp(1 - drift * 0.82, 0.18, 0.92);
    }

    // Physical pointer wind field sweeping through canopy
    let shimmer = 0;
    if (ha > 0.03) {
      const dx = x - io.x;
      const dy = y - io.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < windRadius2) {
        const prox = (1 - Math.sqrt(d2) / windRadius) * ha;
        shimmer = prox;
        const pushScale = 0.018 + Math.min(0.045, io.speed * 0.00008);
        x += clamp(io.vx * pushScale, -16, 16) * prox + (dx / Math.max(8, Math.sqrt(d2))) * 6 * prox;
        y += clamp(io.vy * pushScale, -14, 14) * prox + (dy / Math.max(8, Math.sqrt(d2))) * 5 * prox;

        // Dislodge live Klein-blue & orchid ADROUTER letter-petals along cursor velocity
        if (
          spawnedThisFrame < 6 &&
          st.petals.length < 120 &&
          prox > 0.35 &&
          (io.speed > 28 || hash2(cell.c + Math.floor(t * 30), cell.r) > 0.96)
        ) {
          const cellKey = cell.r * 512 + cell.c;
          if (!st.disturbed.has(cellKey)) {
            st.disturbed.set(cellKey, 1);
            spawnedThisFrame += 1;
            const hP = hash2(cell.c * 3, cell.r + Math.floor(t * 20));
            st.petals.push({
              x,
              y,
              vx: clamp(io.vx * 0.28, -140, 140) - 22 + (hP - 0.5) * 44,
              vy: clamp(io.vy * 0.28, -120, 120) - 18 + (hash2(cell.r, cell.c) - 0.5) * 36,
              ch: cell.ch,
              color: hP > 0.72 ? ORCHID : KLEIN,
              life: 0,
              maxLife: 1.05 + hP * 0.75,
              spin: (hP - 0.5) * 3.5,
            });
          }
        }
      }
    }

    // Regrow gently for recently dislodged canopy cells
    const distVal = st.disturbed.size > 0 ? st.disturbed.get(cell.r * 512 + cell.c) || 0 : 0;
    if (distVal > 0) {
      alpha *= clamp(1 - distVal * 0.72, 0.22, 1);
    }

    if (x < 6 || x > w - 6 || y < 6 || y > h - 22) continue;

    const isBark = cell.k <= 2;
    const isHotSpark = (windZone > 0.28 && hash2(cell.c * 3, cell.r * 5) > 0.80) || (shimmer > 0.62 && hash2(cell.c, cell.r) > 0.76);
    ctx.fillStyle = isHotSpark
      ? WHITE_HOT
      : shimmer > 0.38
        ? KLEIN
        : isBark
          ? INK
          : palette[Math.min(palette.length - 1, cell.k)];
    ctx.globalAlpha = alpha;
    ctx.fillText(cell.ch, x, y);
  }

  // Simulate & render dislodged swirling ADROUTER letter-petals
  if (st.petals.length > 0) {
    ctx.font = `600 ${Math.max(8.5, rowPx * 1.42).toFixed(2)}px ${FONT_FAMILY}`;
    for (let i = st.petals.length - 1; i >= 0; i -= 1) {
      const pt = st.petals[i];
      pt.life += io.dt;
      if (pt.life >= pt.maxLife) {
        st.petals.splice(i, 1);
        continue;
      }
      const curl = Math.sin(pt.life * 5.2 + pt.spin * 3) * 32;
      pt.x += (pt.vx - 24) * io.dt;
      pt.y += (pt.vy + curl * 0.48) * io.dt;
      pt.vx *= Math.exp(-io.dt * 0.9);
      pt.vy *= Math.exp(-io.dt * 0.9);
      if (pt.x < 4 || pt.x > w - 4 || pt.y < 4 || pt.y > h - 20) continue;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = (1 - pt.life / pt.maxLife) * 0.95;
      ctx.fillText(pt.ch, pt.x, pt.y);
    }
  }
  ctx.globalAlpha = 1;

  // Delicate wind-swept Klein-blue & orchid pixel blossom trail drifting left into white space
  for (let i = 0; i < 64; i += 1) {
    const seed = hash2(i, 91);
    const life = (t * (0.16 + seed * 0.14) + seed * 6) % 1;
    const px = Math.round(offX + drawW * (0.12 + hash2(i, 41) * 0.22) - life * w * 0.34);
    const py = Math.round(offY + drawH * (0.08 + hash2(i, 19) * 0.65) - life * 24 + Math.sin(life * 5 + i) * 7);
    if (px < 6 || py < 6 || py > h - 24) continue;
    ctx.fillStyle = i % 4 === 0 ? ORCHID : KLEIN;
    ctx.globalAlpha = (1 - life) * 0.82;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.globalAlpha = 1;

  drawCrosshair(ctx, w * 0.14, h * 0.82, 5, KLEIN, 0.78);
  drawMicroLabel(ctx, 'isolated display channel · 0b prompt mutation', w * 0.14 + 14, h * 0.82, MIST, 'left', 0.84);
}

/* ============================================================================
   08 · CHAT ON STEROIDS — 4-Point Astroid Star & Magnetic Orbital MCP Ring
   ============================================================================ */
function drawChatOnSteroids(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cx = w * 0.50;
  const cy = h * 0.50;
  const starR = Math.min(w, h) * 0.30;
  const cell = 3;
  const ha = io.hoverAlpha;

  // Click fan-out pulse energy
  let burstEnergy = 0;
  for (let p = 0; p < io.pulses.length; p += 1) {
    const prog = io.pulses[p].age / io.pulses[p].maxAge;
    burstEnergy = Math.max(burstEnergy, Math.sin(Math.min(1, prog) * Math.PI) * (1 - prog * 0.4));
  }

  // Bayer-dithered 4-point astroid starlight core
  for (let y = Math.round(cy - starR); y <= Math.round(cy + starR); y += cell) {
    const gy = Math.floor(y / cell);
    for (let x = Math.round(cx - starR); x <= Math.round(cx + starR); x += cell) {
      const gx = Math.floor(x / cell);
      const dx = (x - cx) / starR;
      const dy = (y - cy) / starR;
      const pulse = 1 + 0.08 * Math.sin(t * 1.4) + burstEnergy * 0.24;
      const ast = Math.pow(Math.abs(dx) + 0.001, 0.52) + Math.pow(Math.abs(dy) + 0.001, 0.52);
      const val = clamp(Math.exp(-ast * (2.25 / pulse)) * (1.45 + burstEnergy * 0.35), 0, 1);
      if (val > 0.07 && val > bayer(gx, gy)) {
        const inner = ast < 0.42;
        if (!inner) {
          const isOrchidBurst = burstEnergy > 0.25 && val > 0.35 && val < 0.62 && (gx + gy) % 2 === 0;
          ctx.fillStyle = isOrchidBurst ? ORCHID : val > 0.48 ? KLEIN : INK;
          ctx.fillRect(x, y, cell - 1, cell - 1);
        }
      }
    }
  }

  // Crisp JetBrains Mono 4-point starlight core & axial density ticks
  ctx.font = `400 13px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = burstEnergy > 0.35 ? ORCHID : WHITE_HOT;
  ctx.fillText('✦', Math.round(cx), Math.round(cy));
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.fillStyle = MIST;
  ctx.fillText(':', Math.round(cx), Math.round(cy - starR * 0.92));
  ctx.fillText(':', Math.round(cx), Math.round(cy + starR * 0.92));
  ctx.fillText('·', Math.round(cx - starR * 0.95), Math.round(cy));
  ctx.fillText('·', Math.round(cx + starR * 0.95), Math.round(cy));

  // Sparse tilted elliptical MCP orbits
  const orbits = [
    { rx: w * 0.34, ry: h * 0.16, tilt: -0.26, speed: 0.42, label: 'mcp', glyph: '○' },
    { rx: w * 0.30, ry: h * 0.24, tilt: 0.34, speed: -0.34, label: 'dom', glyph: '+' },
    { rx: w * 0.22, ry: h * 0.34, tilt: 0.08, speed: 0.28, label: 'flow', glyph: '◇' },
  ];

  const tokenGlyphs = ['·', ':', '+', '◦'];
  ctx.font = `400 12px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let o = 0; o < orbits.length; o += 1) {
    const orb = orbits[o];
    const ct = Math.cos(orb.tilt);
    const stSin = Math.sin(orb.tilt);

    const ang = t * orb.speed + o * 2.1;
    const baseNx = cx + Math.cos(ang) * orb.rx * ct - Math.sin(ang) * orb.ry * stSin;
    const baseNy = cy + Math.cos(ang) * orb.rx * stSin + Math.sin(ang) * orb.ry * ct;

    // Magnetic pointer pull toward nearby orbital node
    const distPtr = Math.hypot(io.x - baseNx, io.y - baseNy);
    const mag = ha > 0.02 ? Math.exp(-Math.pow(distPtr / 115, 2)) * ha : 0;
    const nx = baseNx + (io.x - baseNx) * mag * 0.28;
    const ny = baseNy + (io.y - baseNy) * mag * 0.28;

    ctx.fillStyle = mag > 0.25 || burstEnergy > 0.2 ? KLEIN : INK;
    ctx.globalAlpha = 0.22 + mag * 0.38 + burstEnergy * 0.25;
    const pts = 56;
    for (let i = 0; i < pts; i += 1) {
      const a = (i / pts) * Math.PI * 2;
      const lx = Math.cos(a) * orb.rx;
      const ly = Math.sin(a) * orb.ry;
      const px = cx + lx * ct - ly * stSin;
      const py = cy + lx * stSin + ly * ct;
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }

    // High-speed ASCII token packets streaming between node & star core on proximity or fan-out burst
    const streamEnergy = Math.max(mag, burstEnergy);
    if (streamEnergy > 0.08) {
      ctx.font = `400 10.5px ${FONT_FAMILY}`;
      for (let k = 0; k < 4; k += 1) {
        const dir = k % 2 === 0 ? 1 : -1;
        const u = dir > 0 ? ((t * 1.45 + k * 0.25 + o * 0.17) % 1) : 1 - ((t * 1.45 + k * 0.25 + o * 0.17) % 1);
        const tx = lerp(cx, nx, u);
        const ty = lerp(cy, ny, u);
        ctx.fillStyle = dir > 0 ? KLEIN : ORCHID;
        ctx.globalAlpha = streamEnergy * smoothstep(0, 0.12, u) * smoothstep(1, 0.88, u) * 0.95;
        ctx.fillText(tokenGlyphs[(k + o) % tokenGlyphs.length], Math.round(tx), Math.round(ty));
      }
      ctx.font = `400 12px ${FONT_FAMILY}`;
    }

    ctx.globalAlpha = 0.92;
    ctx.fillStyle = mag > 0.3 ? ORCHID : o === 0 || burstEnergy > 0.25 ? KLEIN : INK;
    ctx.fillText(orb.glyph, Math.round(nx), Math.round(ny));
    drawMicroLabel(ctx, orb.label, nx + 10, ny - 8, mag > 0.25 || o === 0 ? KLEIN : MIST, 'left', 0.8 + mag * 0.2);

    const ang2 = ang + Math.PI;
    const sx = cx + Math.cos(ang2) * orb.rx * ct - Math.sin(ang2) * orb.ry * stSin;
    const sy = cy + Math.cos(ang2) * orb.rx * stSin + Math.sin(ang2) * orb.ry * ct;
    ctx.fillStyle = o === 1 ? ORCHID : KLEIN;
    ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3);
  }
  ctx.globalAlpha = 1;
}

/* ============================================================================
   09 · AUDIO MIXING — Interactive Mirrored Rubber Band R3 Spectral Sculptor
   ============================================================================ */
function drawAudioMixing(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cy = Math.round(h * 0.50);
  const xStart = Math.round(w * 0.08);
  const xEnd = Math.round(w * 0.92);
  const span = xEnd - xStart;
  const pxStep = 3;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (typeof st.phaseT !== 'number') st.phaseT = t;
  const stretchRate = ha > 0.01 ? lerp(1.0, 0.55 + (1 - io.ny) * 0.95, ha) : 1.0;
  st.phaseT += io.dt * stretchRate;
  const effT = ha > 0.01 ? st.phaseT : t;
  const eqU = clamp((io.x - xStart) / Math.max(1, span), 0, 1);

  // Centerline
  ctx.fillStyle = HAIRLINE;
  ctx.fillRect(xStart, cy, span, 1);

  for (let x = xStart; x <= xEnd; x += pxStep) {
    const u = (x - xStart) / span;
    const distCenter = Math.abs(u - 0.5) * 2;
    const bell = Math.exp(-distCenter * distCenter * 4.4);
    const h1 = Math.abs(Math.sin(u * 38 - effT * 1.45));
    const h2 = Math.abs(Math.cos(u * 79 + effT * 0.85));
    const spire = Math.pow(h1 * 0.62 + h2 * 0.38, 1.35);

    // Live Gaussian EQ spectral boost centered at pointer X
    const eqDist = (u - eqU) / 0.11;
    const eqBoost = ha > 0.01 ? Math.exp(-eqDist * eqDist) * ha : 0;

    // Symmetric bass transient wave expanding outward from click X
    let waveBoost = 0;
    for (let p = 0; p < io.pulses.length; p += 1) {
      const pl = io.pulses[p];
      const prog = pl.age / pl.maxAge;
      const originU = clamp((pl.x - xStart) / Math.max(1, span), 0, 1);
      const waveDist = Math.abs(u - originU);
      const front = prog * 0.95;
      const env = Math.exp(-Math.pow((waveDist - front) / 0.07, 2)) * (1 - prog * 0.85);
      waveBoost = Math.max(waveBoost, env);
    }

    const basePx = bell * spire * h * 0.44 + bell * 6;
    const sculpted = basePx + eqBoost * (0.42 + 0.58 * spire) * h * 0.34 + waveBoost * h * 0.28;
    const amp = Math.min(Math.round(h * 0.44), Math.round(sculpted / pxStep) * pxStep);

    if (amp < 2) continue;

    // Color transitions from deep #111318 shoulders to electric Klein blue center crest & orchid peaks
    const isCenterBlue = distCenter < 0.36 || eqBoost > 0.28 || waveBoost > 0.25;
    const isOrchidCrest = (eqBoost > 0.58 && amp > h * 0.24) || waveBoost > 0.58;
    ctx.fillStyle = isOrchidCrest ? ORCHID : isCenterBlue ? KLEIN : INK;
    ctx.globalAlpha = clamp(0.35 + bell * 0.65 + eqBoost * 0.4 + waveBoost * 0.4, 0, 1);

    // Draw mirrored pixel columns with subtle dithering at outer tips
    for (let dy = 0; dy < amp; dy += pxStep) {
      const tipRatio = dy / Math.max(1, amp);
      if (tipRatio > 0.72 && hash2(x, dy) > 0.58) continue;
      if (isOrchidCrest && tipRatio > 0.65) {
        ctx.fillStyle = ORCHID;
      } else {
        ctx.fillStyle = isCenterBlue ? KLEIN : INK;
      }
      ctx.fillRect(x, cy - dy - pxStep, pxStep - 1, pxStep - 1);
      ctx.fillRect(x, cy + dy + 1, pxStep - 1, pxStep - 1);
    }

    // Whisper orchid spark + crisp ASCII vertical impulse tips along the envelope
    if (amp > h * 0.14 && x % 12 === 0) {
      ctx.font = `400 10.5px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = amp > h * 0.28 || isOrchidCrest ? ORCHID : isCenterBlue ? KLEIN : INK;
      ctx.globalAlpha = amp > h * 0.28 ? 0.88 : 0.62;
      const tipCh = amp > h * 0.30 ? '*' : amp > h * 0.20 ? '│' : ':';
      ctx.fillText(tipCh, x + 1, cy - amp - 8);
      ctx.fillText(tipCh, x + 1, cy + amp + 9);
    }
  }
  ctx.globalAlpha = 1;

  // Outer ASCII tail echoes along centerline shoulders
  ctx.font = `400 10.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = MIST;
  ctx.globalAlpha = 0.68;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillText(i % 2 === 0 ? '·' : ':', xStart - 10 - i * 10, cy);
    ctx.fillText(i % 2 === 0 ? '·' : ':', xEnd + 10 + i * 10, cy);
  }
  ctx.globalAlpha = 1;

  // Sparse hybrid ASCII/pixel checker clusters floating cleanly in corners
  const drawChecker = (ox, oy, cols, rows, shift) => {
    const s = 8;
    ctx.font = `400 10px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if ((r + c) % 2 !== 0) continue;
        if (hash2(c + shift, r * 3 + shift) > 0.72) continue;
        const gx = Math.round(ox + c * s);
        const gy = Math.round(oy + r * s);
        ctx.fillStyle = (r === 1 && c === 1) ? KLEIN : INK;
        ctx.globalAlpha = 0.76;
        if ((r + c + shift) % 4 === 0) {
          ctx.fillText('+', gx + 2, gy + 2);
        } else {
          ctx.fillRect(gx, gy, 5, 5);
        }
      }
    }
    ctx.globalAlpha = 1;
  };
  drawChecker(w * 0.10, h * 0.72, 5, 4, 2);
  drawChecker(w * 0.82, h * 0.16, 4, 4, 9);

  if (ha > 0.08) {
    const hz = Math.round(60 * Math.pow(200, eqU));
    const hzStr = hz >= 1000 ? `${(hz / 1000).toFixed(1)}khz` : `${hz}hz`;
    drawMicroLabel(ctx, `eq · ${hzStr} · ${stretchRate.toFixed(2)}×`, w * 0.50, h * 0.93, KLEIN, 'center', 0.82 * ha);
  } else {
    drawMicroLabel(ctx, 'r3 · slowed + reverb', w * 0.50, h * 0.93, MIST, 'center', 0.78);
  }
}

/* ============================================================================
   10 · SWAPMEMAYBE — Interactive Radial Moiré & Phase-Inversion Bayer Vortex
   ============================================================================ */
function drawSwapMeMaybe(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const cx = w * 0.47;
  const cy = h * 0.50;
  const maxR = Math.min(w, h) * 0.42;
  const cell = 3;
  const ha = io.hoverAlpha;

  for (let y = Math.round(cy - maxR); y <= Math.round(cy + maxR); y += cell) {
    const gy = Math.floor(y / cell);
    for (let x = Math.round(cx - maxR); x <= Math.round(cx + maxR); x += cell) {
      const gx = Math.floor(x / cell);
      const dx = (x - cx) / maxR;
      const dy = (y - cy) / maxR;
      const r = Math.hypot(dx, dy);
      if (r > 1.0) continue;

      const ang = Math.atan2(dy, dx);
      let swirl = Math.sin(ang * 9 + r * 7.5 - t * 1.15);

      // Live secondary wave interference pole steered by pointer -> 1-bit optical moiré
      if (ha > 0.01) {
        const pdx = (x - io.x) / maxR;
        const pdy = (y - io.y) / maxR;
        const pr = Math.hypot(pdx, pdy);
        const pang = Math.atan2(pdy, pdx);
        const wave2 = Math.sin(pr * 18.0 - t * 2.1 + pang * 3.0);
        swirl = lerp(swirl, swirl * 0.55 + wave2 * 0.65, ha * 0.85);
      }

      let band = smoothstep(-0.18, 0.28, swirl);
      let invRing = 0;

      // Click phase-inversion radial mask sweep
      for (let p = 0; p < io.pulses.length; p += 1) {
        const pl = io.pulses[p];
        const prog = pl.age / pl.maxAge;
        const distP = Math.hypot(x - pl.x, y - pl.y) / maxR;
        const waveR = prog * 1.95;
        const fade = 1 - prog;
        const shell = Math.exp(-Math.pow((distP - waveR) / 0.16, 2)) * fade;
        if (shell > 0.15) {
          band = lerp(band, 1 - band, clamp(shell * 1.15, 0, 1));
          invRing = Math.max(invRing, shell);
        }
      }

      const feather = smoothstep(1.0, 0.62, r);
      const density = band * feather * 0.92;

      if (density > 0.08 && density > bayer(gx, gy)) {
        const isOrchidMask = invRing > 0.42;
        const isCoreBlue = r < 0.42 || (r < 0.68 && (gx + gy) % 3 === 0);
        ctx.fillStyle = isOrchidMask ? ORCHID : isCoreBlue ? KLEIN : INK;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  }

  // Legible JetBrains Mono ASCII radial phase glyphs woven across vortex arms & perimeter
  const vortexGlyphs = ['·', ':', '◦', '/', '×', '○'];
  ctx.font = `400 10.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let ring = 1; ring <= 3; ring += 1) {
    const rad = maxR * (0.36 + ring * 0.25);
    const count = 14 + ring * 6;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + t * (0.14 - ring * 0.025);
      const px = Math.round(cx + Math.cos(a) * rad);
      const py = Math.round(cy + Math.sin(a) * rad);
      ctx.fillStyle = ring === 1 ? KLEIN : ring === 2 ? INK : MIST;
      ctx.globalAlpha = ring === 3 ? 0.68 : 0.72;
      ctx.fillText(vortexGlyphs[(i + ring) % vortexGlyphs.length], px, py);
    }
  }
  ctx.globalAlpha = 1;
  drawCrosshair(ctx, cx, cy, 4, ORCHID, 0.85);
  if (ha > 0.05) {
    drawCrosshair(ctx, io.x, io.y, 4, KLEIN, ha * 0.72);
  }
}

/* ============================================================================
   11 · PATCHPILOT — Interactive Fault Injection & Autonomous Repair DAG
   ============================================================================ */
function drawPatchPilot(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const nodes = [
    { x: 0.14, y: 0.50, label: 'spec' },
    { x: 0.34, y: 0.28, label: 'graph' },
    { x: 0.34, y: 0.72, label: 'fault', fault: true },
    { x: 0.58, y: 0.38, label: 'patch' },
    { x: 0.58, y: 0.68, label: 'sandbox' },
    { x: 0.82, y: 0.50, label: 'pass' },
  ];
  const edges = [
    [0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5],
  ];
  const ha = io.hoverAlpha;

  const st = io.state;
  // Click anywhere to inject an orchid fault anomaly at nearest node & trigger autonomous repair wave
  consumeNewPulses(io, (p) => {
    let best = 2;
    let bestD = Infinity;
    for (let i = 0; i < nodes.length; i += 1) {
      const d = Math.hypot(nodes[i].x * w - p.x, nodes[i].y * h - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    st.repair = { nodeIdx: best, age: 0, duration: 2.25 };
  });

  if (st.repair) {
    st.repair.age += io.dt;
    if (st.repair.age >= st.repair.duration) {
      st.repair = null;
    }
  }

  // Hover traces upstream & downstream test-to-code dependency edges for nearest node
  let hoveredNode = -1;
  const tracedEdges = new Set();
  const tracedNodes = new Set();
  if (ha > 0.05) {
    let bestD = 64;
    for (let i = 0; i < nodes.length; i += 1) {
      const d = Math.hypot(nodes[i].x * w - io.x, nodes[i].y * h - io.y);
      if (d < bestD) {
        bestD = d;
        hoveredNode = i;
      }
    }
    if (hoveredNode >= 0) {
      tracedNodes.add(hoveredNode);
      // Downstream BFS
      const downQ = [hoveredNode];
      while (downQ.length) {
        const cur = downQ.shift();
        for (let ei = 0; ei < edges.length; ei += 1) {
          if (edges[ei][0] === cur) {
            tracedEdges.add(ei);
            if (!tracedNodes.has(edges[ei][1])) {
              tracedNodes.add(edges[ei][1]);
              downQ.push(edges[ei][1]);
            }
          }
        }
      }
      // Upstream BFS
      const upQ = [hoveredNode];
      while (upQ.length) {
        const cur = upQ.shift();
        for (let ei = 0; ei < edges.length; ei += 1) {
          if (edges[ei][1] === cur) {
            tracedEdges.add(ei);
            if (!tracedNodes.has(edges[ei][0])) {
              tracedNodes.add(edges[ei][0]);
              upQ.push(edges[ei][0]);
            }
          }
        }
      }
    }
  }

  // Periodic lock cycle at rest, or interactive repair phase when fault injected
  const cycle = (t * 0.22) % 1;
  let lock = smoothstep(0.32, 0.62, cycle) * (1 - smoothstep(0.90, 1.0, cycle));
  let faultNodeIdx = 2;
  let repairPhase = '';
  let repairProg = 0;
  if (st.repair) {
    faultNodeIdx = st.repair.nodeIdx;
    repairProg = st.repair.age / st.repair.duration;
    if (repairProg < 0.26) {
      lock = 0.05;
      repairPhase = '× err · scan';
    } else if (repairProg < 0.62) {
      lock = smoothstep(0.26, 0.60, repairProg);
      repairPhase = 'patch · verify';
    } else {
      lock = 1;
      repairPhase = '● ok';
    }
  }

  // Dotted dependency edges
  for (let ei = 0; ei < edges.length; ei += 1) {
    const [ia, ib] = edges[ei];
    const a = nodes[ia];
    const b = nodes[ib];
    const ax = a.x * w;
    const ay = a.y * h;
    const bx = b.x * w;
    const by = b.y * h;
    const isTraced = tracedEdges.has(ei);
    const isFixedPath = ia === faultNodeIdx || ib === 5 || (st.repair && repairProg > 0.22);
    const activeEdge = isTraced || (isFixedPath && lock > 0.5);

    ctx.fillStyle = st.repair && repairProg < 0.28 && (ia === faultNodeIdx || ib === faultNodeIdx)
      ? ORCHID
      : activeEdge
        ? KLEIN
        : INK;
    ctx.globalAlpha = isTraced ? 0.94 : activeEdge ? 0.76 : hoveredNode >= 0 ? lerp(0.26, 0.14, ha) : 0.26;
    const steps = 28;
    for (let s = 2; s < steps - 1; s += 1) {
      const u = s / steps;
      ctx.fillRect(Math.round(ax + (bx - ax) * u), Math.round(ay + (by - ay) * u), isTraced ? 2.5 : 2, isTraced ? 1.5 : 1);
    }
    // Travelling verification pulse along edges during interactive repair wave
    if (st.repair && repairProg >= 0.18 && repairProg <= 0.78) {
      const u = ((repairProg - 0.18) / 0.60 * 1.4 + ei * 0.12) % 1;
      ctx.fillStyle = repairProg < 0.36 ? ORCHID : KLEIN;
      ctx.globalAlpha = 0.95;
      ctx.fillRect(Math.round(ax + (bx - ax) * u) - 2, Math.round(ay + (by - ay) * u) - 2, 4, 4);
    }
    const mx = ax + (bx - ax) * 0.68;
    const my = ay + (by - ay) * 0.68;
    ctx.font = `400 10px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▸', Math.round(mx), Math.round(my));
  }
  ctx.globalAlpha = 1;

  // Glitch pixel cluster around fault node snapping into clean 4x4 grid alignment
  const fNode = nodes[faultNodeIdx];
  const fx = fNode.x * w;
  const fy = fNode.y * h;
  for (let i = 0; i < 16; i += 1) {
    const gx = (i % 4 - 1.5) * 7;
    const gy = (Math.floor(i / 4) - 1.5) * 7;
    const rx = (hash2(i, 13 + faultNodeIdx) - 0.5) * 52;
    const ry = (hash2(i, 29 + faultNodeIdx) - 0.5) * 44;
    const px = Math.round(fx + rx * (1 - lock) + gx * lock);
    const py = Math.round(fy + ry * (1 - lock) + gy * lock);
    ctx.fillStyle = lock > 0.55 ? KLEIN : ORCHID;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(px, py, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Render nodes
  ctx.font = `500 13px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    const nx = Math.round(n.x * w);
    const ny = Math.round(n.y * h);
    const isHov = hoveredNode === i;
    const isFaultTarget = i === faultNodeIdx && lock < 0.5;
    const verified = (i === 5 && lock > 0.55) || (st.repair && i === faultNodeIdx && lock > 0.85);
    ctx.fillStyle = isFaultTarget ? ORCHID : verified || isHov || tracedNodes.has(i) ? KLEIN : INK;
    const sym = isFaultTarget && st.repair ? '×' : verified ? '●' : isHov ? '◎' : '○';
    ctx.fillText(sym, nx, ny);
    const lbl = isFaultTarget && st.repair ? '× err' : n.label;
    drawMicroLabel(ctx, lbl, nx, ny - 18, isFaultTarget ? ORCHID : verified || isHov ? KLEIN : MIST, 'center', 0.86);
  }

  if (repairPhase) {
    const fade = 1 - smoothstep(0.86, 1.0, repairProg);
    drawMicroLabel(
      ctx,
      repairPhase,
      w * 0.50,
      h * 0.90,
      repairProg < 0.28 ? ORCHID : KLEIN,
      'center',
      fade * 0.9,
    );
  }
}

/* ============================================================================
   11 · CONVERGECART — Steerable Bifurcating Intent Router & Query Bursts
   ============================================================================ */
function drawConvergeCart(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const baseCy = h * 0.50;
  const x0 = w * 0.08;
  const xPrism = w * 0.44;
  const x1 = w * 0.90;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (typeof st.bias !== 'number') {
    st.bias = 0; // -1..+1 (positive = more buy upper flux, negative = more browse lower flux)
    st.bursts = [];
  }

  // Pointer Y (or dragging the prism) dynamically steers split angle & flux balance
  const targetBias = ha > 0.01 ? clamp((0.5 - io.ny) * 1.45, -0.68, 0.68) * ha : 0;
  const rate = io.down ? 16 : 7.5;
  st.bias += (targetBias - st.bias) * (1 - Math.exp(-io.dt * rate));
  if (ha === 0 && Math.abs(st.bias) < 0.002) st.bias = 0;

  const buyRatio = clamp(0.5 + st.bias * 0.48, 0.18, 0.82);
  const cy = baseCy - st.bias * h * 0.06;

  // Click fires a dense burst of incoming query glyphs into the prism
  consumeNewPulses(io, () => {
    const qGlyphs = ['·', '◦', '+', '?'];
    for (let k = 0; k < 14; k += 1) {
      const rnd = hash2(k * 17, Math.floor(t * 40) + st.bursts.length);
      st.bursts.push({
        p: -(k * 0.025),
        speed: 0.62 + rnd * 0.24,
        isBuy: rnd < buyRatio,
        ch: qGlyphs[k % qGlyphs.length],
        seed: k,
      });
    }
    if (st.bursts.length > 48) st.bursts.splice(0, st.bursts.length - 48);
  });

  // Incoming baseline + bifurcating guide hairlines
  ctx.fillStyle = HAIRLINE;
  ctx.fillRect(Math.round(x0), Math.round(cy), Math.round(xPrism - x0), 1);

  const buySpread = h * (0.30 - st.bias * 0.07);
  const browseSpread = h * (0.30 + st.bias * 0.07);
  const curveY = (u, dir) => cy + dir * Math.pow(u, 1.35) * (dir < 0 ? buySpread : browseSpread);

  for (let s = 0; s <= 48; s += 1) {
    const u = s / 48;
    const x = Math.round(xPrism + (x1 - xPrism) * u);
    ctx.fillStyle = KLEIN;
    ctx.globalAlpha = 0.24 + Math.max(0, st.bias) * 0.35;
    ctx.fillRect(x, Math.round(curveY(u, -1)), 1, 1);
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.20 + Math.max(0, -st.bias) * 0.30;
    ctx.fillRect(x, Math.round(curveY(u, 1)), 1, 1);
  }
  ctx.globalAlpha = 1;

  // Flowing monospace micro-particles splitting cleanly through prism
  const glyphs = ['·', '◦', '+', '·'];
  ctx.font = `400 11px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 36; i += 1) {
    const speed = 0.22 + hash2(i, 3) * 0.14;
    const p = (t * speed + i / 36) % 1;
    // Balanced 50/50 at rest (i % 2 === 0), smoothly re-weighted by buyRatio during interaction
    const slot = (i % 2 === 0 ? 0.25 : 0.75) + (hash2(i, 19) - 0.5) * 0.44;
    const isBuy = st.bias === 0 ? i % 2 === 0 : slot < buyRatio;
    let px;
    let py;
    let color = INK;

    if (p < 0.42) {
      const u = p / 0.42;
      px = x0 + (xPrism - x0) * u;
      py = cy + Math.sin(u * 10 + i) * 4 * (1 - u);
      color = INK;
    } else {
      const u = (p - 0.42) / 0.58;
      px = xPrism + (x1 - xPrism) * u;
      py = curveY(u, isBuy ? -1 : 1) + Math.sin(u * 7 + i) * 3;
      color = isBuy ? KLEIN : INK;
    }
    ctx.fillStyle = color;
    ctx.globalAlpha = smoothstep(0, 0.08, p) * smoothstep(1, 0.88, p) * 0.9;
    ctx.fillText(glyphs[i % glyphs.length], Math.round(px), Math.round(py));
  }

  // Render click-triggered dense query glyph bursts
  for (let i = st.bursts.length - 1; i >= 0; i -= 1) {
    const b = st.bursts[i];
    b.p += io.dt * b.speed;
    if (b.p >= 1) {
      st.bursts.splice(i, 1);
      continue;
    }
    if (b.p < 0) continue;
    let px;
    let py;
    let col;
    if (b.p < 0.42) {
      const u = b.p / 0.42;
      px = x0 + (xPrism - x0) * u;
      py = cy + Math.sin(u * 14 + b.seed) * 6 * (1 - u);
      col = ORCHID;
    } else {
      const u = (b.p - 0.42) / 0.58;
      px = xPrism + (x1 - xPrism) * u;
      py = curveY(u, b.isBuy ? -1 : 1) + Math.sin(u * 9 + b.seed) * 4;
      col = b.isBuy ? KLEIN : ORCHID;
    }
    ctx.fillStyle = col;
    ctx.globalAlpha = smoothstep(0, 0.06, b.p) * smoothstep(1, 0.86, b.p) * 0.96;
    ctx.fillText(b.ch, Math.round(px), Math.round(py));
  }
  ctx.globalAlpha = 1;

  // Crisp central ASCII diamond prism
  ctx.font = `500 20px ${FONT_FAMILY}`;
  ctx.fillStyle = io.down ? ORCHID : KLEIN;
  ctx.fillText('◇', Math.round(xPrism), Math.round(cy));
  drawMicroLabel(ctx, 'buy', x1 - 4, curveY(0.95, -1) - 14, KLEIN, 'right', 0.9);
  drawMicroLabel(ctx, 'browse', x1 - 4, curveY(0.95, 1) + 14, INK, 'right', 0.78);

  if (ha > 0.06) {
    const buyPct = Math.round(buyRatio * 100);
    drawMicroLabel(ctx, `buy ${buyPct}% · browse ${100 - buyPct}%`, xPrism, h * 0.92, KLEIN, 'center', ha * 0.82);
  }
}

/* ============================================================================
   12 · ORBIT CORE — Interactive Clash-Scramble & Zero-Clash Solver Matrix
   ============================================================================ */
function drawOrbitCore(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const n = 7;
  const gridPx = Math.min(w * 0.68, h * 0.72);
  const step = gridPx / n;
  const ox = Math.round((w - gridPx) * 0.5);
  const oy = Math.round((h - gridPx) * 0.5);
  const ha = io.hoverAlpha;

  const SOLUTIONS = [
    [0, 2, 4, 6, 1, 3, 5],
    [0, 1, 2, 3, 4, 5, 6],
    [3, 6, 2, 5, 1, 4, 0],
    [5, 2, 6, 3, 0, 4, 1],
    [1, 4, 0, 6, 2, 5, 3],
  ];

  const st = io.state;
  if (typeof st.solveAge !== 'number') {
    st.solveAge = -1; // -1 = resting serene v2 oscillation
    st.solIdx = 0;
    st.clashedPerm = null;
    st.targetPerm = SOLUTIONS[0];
  }

  consumeNewPulses(io, () => {
    st.solIdx = (st.solIdx + 1) % SOLUTIONS.length;
    st.targetPerm = SOLUTIONS[st.solIdx];
    // Generate an intentional conflict scramble with visible column clashes before solving
    const scramble = [];
    for (let r = 0; r < n; r += 1) {
      scramble.push(Math.floor(hash2(r * 13 + st.solIdx * 7, Math.floor(t * 25) + io.clickCount) * n));
    }
    // Guarantee at least one explicit collision
    scramble[2] = scramble[0];
    scramble[5] = scramble[3];
    st.clashedPerm = scramble;
    st.solveAge = 0.001;
  });

  if (st.solveAge > 0) {
    st.solveAge += io.dt;
    if (st.solveAge > 2.6) {
      st.solveAge = -1;
    }
  }

  // Hover row/column constraint highlight
  let hovRow = -1;
  let hovCol = -1;
  if (ha > 0.05 && io.x >= ox && io.x <= ox + gridPx && io.y >= oy && io.y <= oy + gridPx) {
    hovCol = clamp(Math.floor((io.x - ox) / step), 0, n - 1);
    hovRow = clamp(Math.floor((io.y - oy) / step), 0, n - 1);
    // Constraint cross-lines
    ctx.fillStyle = KLEIN;
    ctx.globalAlpha = ha * 0.14;
    ctx.fillRect(ox, Math.round(oy + (hovRow + 0.5) * step), gridPx, 1);
    ctx.fillRect(Math.round(ox + (hovCol + 0.5) * step), oy, 1, gridPx);
    ctx.globalAlpha = 1;
  }

  // Delicate '+' schedule grid intersections & subtle '·' slot coordinates (zero outer borders)
  ctx.font = `400 10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let r = 0; r <= n; r += 1) {
    for (let c = 0; c <= n; c += 1) {
      const onConstraint = ha > 0.05 && (r === hovRow || r === hovRow + 1 || c === hovCol || c === hovCol + 1);
      drawCrosshair(ctx, ox + c * step, oy + r * step, 2, onConstraint ? KLEIN : MIST, onConstraint ? 0.72 : 0.36);
      if (r < n && c < n && (r + c) % 3 === 0) {
        ctx.fillStyle = MIST;
        ctx.globalAlpha = 0.42;
        ctx.fillText('·', Math.round(ox + (c + 0.5) * step), Math.round(oy + (r + 0.5) * step));
      }
    }
  }
  ctx.globalAlpha = 1;

  // Compute current slot positions (rest vs scramble->solve)
  const permA = SOLUTIONS[0];
  const permB = SOLUTIONS[1];
  const restBlend = smoothstep(0.15, 0.85, 0.5 + 0.5 * Math.sin(t * 0.65));
  const solveBlend = st.solveAge > 0 ? smoothstep(0.32, 1.32, st.solveAge) : 1;
  const isClashing = st.solveAge > 0 && st.solveAge < 0.52;

  // Track occupied columns during clash phase
  const colCounts = new Array(n).fill(0);
  if (isClashing && st.clashedPerm) {
    for (let r = 0; r < n; r += 1) colCounts[st.clashedPerm[r]] += 1;
  }

  for (let r = 0; r < n; r += 1) {
    const col = st.solveAge > 0 && st.clashedPerm
      ? lerp(st.clashedPerm[r], st.targetPerm[r], solveBlend)
      : permA[r] * (1 - restBlend) + permB[r] * restBlend;
    const bx = Math.round(ox + col * step + 4);
    const by = Math.round(oy + r * step + 4);
    const bs = Math.max(8, Math.round(step - 8));
    const hasConflict = isClashing && st.clashedPerm && colCounts[st.clashedPerm[r]] > 1;
    const onHoverLine = hovRow === r || Math.round(col) === hovCol;
    const isBlue = onHoverLine || r % 2 === 0;

    // Crisp Bayer-dithered timetable slot tile
    for (let py = 0; py < bs; py += 3) {
      for (let px = 0; px < bs; px += 3) {
        const dense = hasConflict ? 0.86 : onHoverLine ? 0.90 : isBlue ? 0.78 : 0.64;
        if (dense > bayer(Math.floor(px / 3), Math.floor(py / 3))) {
          ctx.fillStyle = hasConflict ? ORCHID : isBlue ? KLEIN : INK;
          ctx.fillRect(bx + px, by + py, 2, 2);
        }
      }
    }

    if (hasConflict) {
      ctx.fillStyle = ORCHID;
      ctx.font = `500 10px ${FONT_FAMILY}`;
      ctx.fillText('×', Math.round(bx + bs * 0.5), Math.round(by + bs * 0.5));
    }
  }

  const statusText = isClashing
    ? 'resolving clashes…'
    : st.solveAge > 0 && st.solveAge < 1.5
      ? 'solving optimal trace…'
      : '0 clashes · optimal trace';
  drawMicroLabel(ctx, statusText, w * 0.50, oy + gridPx + 20, isClashing ? ORCHID : MIST, 'center', 0.82);
}

/* ============================================================================
   17 · OANDA MCP — Interactive Microstructure Tape Crosshair & Order-Flow Pulse
   ============================================================================ */
function drawOandaMcp(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const x0 = Math.round(w * 0.08);
  const x1 = Math.round(w * 0.92);
  const topY = Math.round(h * 0.18);
  const botY = Math.round(h * 0.76);
  const span = x1 - x0;
  const bars = 46;
  const stepX = span / bars;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (!st.impulses) st.impulses = [];

  // Click injects a live liquidity/volatility order-flow impulse into the candlestick tape
  consumeNewPulses(io, (p) => {
    const barIdx = clamp(Math.round((p.x - x0) / stepX), 0, bars - 1);
    const dir = p.y < (topY + botY) * 0.5 ? -1 : 1; // -1 = bullish upward spike, +1 = bearish downward spike
    st.impulses.push({
      barIdx,
      dir,
      age: 0,
      maxAge: 2.2,
    });
    if (st.impulses.length > 5) st.impulses.shift();
  });

  for (let i = st.impulses.length - 1; i >= 0; i -= 1) {
    st.impulses[i].age += io.dt;
    if (st.impulses[i].age >= st.impulses[i].maxAge) st.impulses.splice(i, 1);
  }

  // Alert threshold hairline
  const alertY = Math.round(topY + (botY - topY) * 0.36);
  ctx.fillStyle = KLEIN;
  ctx.globalAlpha = 0.28;
  for (let x = x0; x < x1; x += 6) {
    ctx.fillRect(x, alertY, 3, 1);
  }
  ctx.globalAlpha = 1;
  drawMicroLabel(ctx, 'alert', x1 + 6, alertY, KLEIN, 'left', 0.8);

  // Deterministic pseudo-walk candlesticks + live injected order-flow impulses
  let price = 0.54;
  let lastX = x0;
  let lastY = topY + (botY - topY) * price;
  const scrollShift = Math.floor(t * 2.2);
  const snappedBar = ha > 0.04 ? clamp(Math.round((io.x - x0) / stepX), 0, bars - 1) : -1;
  let snappedInfo = null;

  for (let i = 0; i < bars; i += 1) {
    const idx = i + scrollShift;
    let delta = (hash2(idx, 19) - 0.495) * 0.14;
    let volBoost = 0;

    for (let k = 0; k < st.impulses.length; k += 1) {
      const imp = st.impulses[k];
      const prog = imp.age / imp.maxAge;
      const dist = Math.abs(i - imp.barIdx);
      const env = Math.exp(-Math.pow(dist / (2.5 + prog * 4.5), 2)) * (1 - prog);
      delta += imp.dir * 0.16 * env;
      volBoost = Math.max(volBoost, env);
    }

    const open = price;
    price = clamp(price + delta, 0.12, 0.88);
    const close = price;
    const hi = clamp(Math.min(open, close) - (hash2(idx, 41) * 0.09 + volBoost * 0.11), 0.05, 0.93);
    const lo = clamp(Math.max(open, close) + (hash2(idx, 67) * 0.09 + volBoost * 0.11), 0.05, 0.95);

    const x = Math.round(x0 + i * stepX);
    const yHi = Math.round(topY + (botY - topY) * hi);
    const yLo = Math.round(topY + (botY - topY) * lo);
    const yOpen = Math.round(topY + (botY - topY) * open);
    const yClose = Math.round(topY + (botY - topY) * close);

    const isSnapped = i === snappedBar;
    const crossedAlert = yHi <= alertY;
    ctx.fillStyle = volBoost > 0.35 ? ORCHID : isSnapped || crossedAlert ? KLEIN : INK;
    ctx.globalAlpha = isSnapped ? 1 : crossedAlert || volBoost > 0.2 ? 0.92 : 0.65;
    ctx.fillRect(x, yHi, 1, Math.max(2, yLo - yHi));

    const bodyTop = Math.min(yOpen, yClose);
    const bodyH = Math.max(2, Math.abs(yClose - yOpen));
    ctx.fillRect(x - 1, bodyTop, isSnapped ? 4 : 3, bodyH);

    // Legible JetBrains Mono microstructure tape glyphs woven on alternating bars
    if (i % 3 === 0 || volBoost > 0.4) {
      ctx.font = `400 10.5px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const ch = volBoost > 0.4 || crossedAlert ? '┼' : yClose < yOpen ? '├' : '┤';
      ctx.fillText(ch, x, Math.round((yOpen + yClose) * 0.5));
    }

    if (isSnapped) {
      // Map normalized price [0..1] (inverted Y) into realistic EUR/USD practice quote
      const quote = 1.0950 - close * 0.0220;
      const dQuote = (open - close) * 0.0220;
      snappedInfo = { x, y: yClose, quote, dQuote };
    }

    if (i === bars - 1) {
      lastX = x;
      lastY = yClose;
    }
  }
  ctx.globalAlpha = 1;

  // Snapped full-canvas market crosshair + whisper price/delta micro-tag on hover
  if (snappedInfo && ha > 0.04) {
    ctx.fillStyle = KLEIN;
    ctx.globalAlpha = ha * 0.24;
    for (let x = x0; x <= x1; x += 6) ctx.fillRect(x, snappedInfo.y, 2, 1);
    for (let y = topY; y <= botY; y += 6) ctx.fillRect(snappedInfo.x, y, 1, 2);
    ctx.globalAlpha = 1;
    drawCrosshair(ctx, snappedInfo.x, snappedInfo.y, 8, KLEIN, ha * 0.95);
    const sign = snappedInfo.dQuote >= 0 ? '+' : '';
    const tag = `${snappedInfo.quote.toFixed(4)}  ${sign}${snappedInfo.dQuote.toFixed(4)}`;
    const alignRight = snappedInfo.x > x0 + span * 0.68;
    drawMicroLabel(
      ctx,
      tag,
      snappedInfo.x + (alignRight ? -12 : 12),
      Math.max(topY + 8, snappedInfo.y - 12),
      snappedInfo.dQuote >= 0 ? KLEIN : ORCHID,
      alignRight ? 'right' : 'left',
      ha * 0.92,
    );
  } else {
    // Live drifting crosshair at latest tick
    drawCrosshair(ctx, lastX, lastY, 7, KLEIN, 0.92);
  }

  drawRulerTicks(ctx, x0, botY + 14, span, 24, false, MIST, 0.55);
  drawMicroLabel(ctx, 'oanda v20 · practice-first mcp', x0, botY + 30, MIST, 'left', 0.78);
}

/* ============================================================================
   18 · HEARTHSIDE CHAT — Gliding Starlight Horizon & Perturbed Water Ripples
   ============================================================================ */
function drawHearthside(ctx, w, h, t, io = createDefaultIo(w, h)) {
  const baseCx = w * 0.50;
  const horizonY = Math.round(h * 0.58);
  const baseStarY = Math.round(h * 0.30);
  const starR = Math.min(w, h) * 0.25;
  const cell = 3;
  const ha = io.hoverAlpha;

  const st = io.state;
  if (typeof st.starOffX !== 'number') {
    st.starOffX = 0;
    st.starOffY = 0;
    st.ripples = [];
    st.lastRippleAt = 0;
  }

  // Hover in upper sky smoothly glides the glowing Bayer star + parallax ridge
  const inSky = ha > 0.02 && io.y < horizonY;
  const inWater = ha > 0.02 && io.y >= horizonY;
  const targetStarOffX = inSky ? clamp((io.x - baseCx) * 0.42, -w * 0.22, w * 0.22) * ha : 0;
  const targetStarOffY = inSky ? clamp((io.y - baseStarY) * 0.32, -h * 0.10, h * 0.08) * ha : 0;
  const glide = 1 - Math.exp(-io.dt * 7.5);
  st.starOffX += (targetStarOffX - st.starOffX) * glide;
  st.starOffY += (targetStarOffY - st.starOffY) * glide;
  if (ha === 0 && Math.abs(st.starOffX) < 0.05) st.starOffX = 0;
  if (ha === 0 && Math.abs(st.starOffY) < 0.05) st.starOffY = 0;

  // Hover motion on water spawns delicate expanding horizontal ASCII ripples
  if (inWater && io.speed > 45 && t - st.lastRippleAt > 0.22) {
    st.lastRippleAt = t;
    st.ripples.push({
      x: clamp(io.x, w * 0.14, w * 0.86),
      y: clamp(io.y, horizonY + 8, h - 10),
      age: 0,
      maxAge: 1.55,
      strength: 0.72,
    });
  }

  // Clicking on water (or anywhere on horizon/lake) spawns a crisp broad water ripple
  consumeNewPulses(io, (p) => {
    st.ripples.push({
      x: clamp(p.x, w * 0.14, w * 0.86),
      y: clamp(Math.max(p.y, horizonY + 12), horizonY + 10, h - 12),
      age: 0,
      maxAge: 1.85,
      strength: 1.15,
    });
    if (st.ripples.length > 8) st.ripples.shift();
  });

  for (let i = st.ripples.length - 1; i >= 0; i -= 1) {
    st.ripples[i].age += io.dt;
    if (st.ripples[i].age >= st.ripples[i].maxAge) st.ripples.splice(i, 1);
  }

  const cx = baseCx + st.starOffX;
  const starY = Math.round(baseStarY + st.starOffY);

  // Radiant Bayer-dithered 4-point astroid starlight above horizon
  const starBox = starR * 1.48;
  for (let y = Math.max(8, Math.round(starY - starBox)); y < horizonY; y += cell) {
    const gy = Math.floor(y / cell);
    for (let x = Math.max(8, Math.round(cx - starBox)); x <= Math.min(w - 8, Math.round(cx + starBox)); x += cell) {
      const gx = Math.floor(x / cell);
      const dx = (x - cx) / starR;
      const dy = (y - starY) / starR;
      const ast = Math.pow(Math.abs(dx) + 0.001, 0.48) + Math.pow(Math.abs(dy) + 0.001, 0.48);
      const radFade = smoothstep(1.42, 0.82, Math.hypot(dx, dy));
      const pulse = 1 + 0.06 * Math.sin(t * 1.1) + (inSky ? 0.06 * ha : 0);
      const val = clamp(Math.exp(-ast * (2.05 / pulse)) * 1.55 * radFade, 0, 1);

      // Luminous hollow pure-white inner star core surrounded by electric Klein-blue Bayer halo
      if (ast < 0.34) continue;
      if (val > 0.07 && val > bayer(gx, gy)) {
        const spark = val > 0.18 && val < 0.34 && hash2(gx, gy) > 0.84;
        ctx.fillStyle = spark ? ORCHID : val > 0.24 ? KLEIN : INK;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  }

  // Quiet distant Bayer-dithered ridge resting on right horizon with subtle opposite parallax
  const ridgeShift = -st.starOffX * 0.22;
  const ridgeStart = Math.round(w * 0.56 + ridgeShift);
  const ridgeEnd = Math.round(w * 0.88 + ridgeShift);
  for (let x = Math.max(10, ridgeStart); x < Math.min(w - 10, ridgeEnd); x += cell) {
    const u = (x - ridgeStart) / Math.max(1, ridgeEnd - ridgeStart);
    const peakH = (Math.sin(u * Math.PI) * 0.72 + Math.sin(u * 9.4) * 0.16) * h * 0.14;
    for (let y = horizonY - Math.round(peakH); y < horizonY; y += cell) {
      const depth = (y - (horizonY - peakH)) / Math.max(1, peakH);
      if (depth * 0.72 > bayer(Math.floor(x / cell), Math.floor(y / cell))) {
        ctx.fillStyle = INK;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Crisp JetBrains Mono starlight core & axial cusp ticks around Bayer star
  ctx.font = `400 12px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = WHITE_HOT;
  ctx.globalAlpha = 0.96;
  ctx.fillText('✦', Math.round(cx), Math.round(starY));
  ctx.font = `400 10.5px ${FONT_FAMILY}`;
  ctx.fillStyle = MIST;
  ctx.globalAlpha = 0.72;
  ctx.fillText('·', Math.round(cx), Math.round(starY - starR * 1.15));
  ctx.fillText('·', Math.round(cx - starR * 1.18), Math.round(starY));
  ctx.fillText('·', Math.round(cx + starR * 1.18), Math.round(starY));
  ctx.globalAlpha = 1;

  // Quiet horizontal horizon line
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.24;
  ctx.fillRect(Math.round(w * 0.10), horizonY, Math.round(w * 0.80), 1);
  ctx.globalAlpha = 1;

  // Shimmering hybrid ASCII & pixel water reflections (~ ─ = - ·) physically perturbed by ripples
  const waterPatterns = [
    '~ ─ = ─ ~',
    '─ · = · ─',
    '-  ~  -',
    '· - · - ·',
    '~  ·  ~',
    '·   -   ·',
  ];
  ctx.font = `400 11px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 11; row += 1) {
    const ry = horizonY + 10 + row * 10;
    if (ry > h - 8) break;
    const spread = (1 - row / 13) * starR * 0.82 + 12;

    // Evaluate horizontal perturbation from expanding water ripples
    let rippleSway = 0;
    let rippleGlow = 0;
    for (let ri = 0; ri < st.ripples.length; ri += 1) {
      const rp = st.ripples[ri];
      const prog = rp.age / rp.maxAge;
      const dy = Math.abs(ry - rp.y);
      const waveRadY = prog * 68;
      const env = Math.exp(-Math.pow((dy - waveRadY * 0.45) / 14, 2)) * (1 - prog) * rp.strength;
      rippleSway += Math.sin((ry - rp.y) * 0.42 - prog * 18) * 14 * env;
      rippleGlow = Math.max(rippleGlow, env);
    }

    const sway = Math.sin(t * 1.4 + row * 0.85) * (3 + row * 0.55) + rippleSway;
    const segW = Math.max(6, Math.round(spread * (0.42 + 0.34 * Math.sin(t * 1.8 + row * 1.3) + rippleGlow * 0.42)));

    if (row % 2 === 0) {
      ctx.fillStyle = rippleGlow > 0.48 ? ORCHID : row < 6 || rippleGlow > 0.18 ? KLEIN : INK;
      ctx.globalAlpha = clamp((1 - row / 12) * 0.82 + rippleGlow * 0.25, 0, 1);
      ctx.fillRect(Math.round(cx + sway - segW * 0.5), ry, segW, 2);
    } else {
      ctx.fillStyle = rippleGlow > 0.52 ? ORCHID : row < 7 || rippleGlow > 0.18 ? KLEIN : INK;
      ctx.globalAlpha = clamp((1 - row / 12) * 0.84 + rippleGlow * 0.22, 0, 1);
      const pat = waterPatterns[Math.floor(row / 2) % waterPatterns.length];
      ctx.fillText(pat, Math.round(cx - sway * 0.65), ry);
    }
  }

  // Render expanding horizontal ASCII water ripples (~ - = ·)
  if (st.ripples.length > 0) {
    const rGlyphs = ['~', '-', '=', '·'];
    ctx.font = `400 10.5px ${FONT_FAMILY}`;
    for (let ri = 0; ri < st.ripples.length; ri += 1) {
      const rp = st.ripples[ri];
      const prog = rp.age / rp.maxAge;
      const fade = (1 - prog) * rp.strength;
      const rxSpan = 16 + prog * w * 0.30;
      const rySpan = 3 + prog * 24;
      for (let side = -1; side <= 1; side += 2) {
        const gx = Math.round(rp.x + side * rxSpan);
        const gy = Math.round(rp.y);
        if (gx > 14 && gx < w - 14 && gy > horizonY + 3 && gy < h - 6) {
          ctx.fillStyle = prog < 0.35 ? ORCHID : KLEIN;
          ctx.globalAlpha = clamp(fade * 0.85, 0, 0.92);
          ctx.fillText(rGlyphs[(ri + (side > 0 ? 0 : 1)) % rGlyphs.length], gx, gy);
        }
        const gxMid = Math.round(rp.x + side * rxSpan * 0.55);
        const gyUp = Math.round(rp.y - rySpan * 0.45);
        const gyDn = Math.round(rp.y + rySpan * 0.45);
        ctx.fillStyle = KLEIN;
        ctx.globalAlpha = clamp(fade * 0.62, 0, 0.78);
        if (gxMid > 14 && gxMid < w - 14) {
          if (gyUp > horizonY + 3) ctx.fillText('·', gxMid, gyUp);
          if (gyDn < h - 6) ctx.fillText('-', gxMid, gyDn);
        }
      }
    }
  }
  ctx.globalAlpha = 1;

  // Quiet corner '+' constellations echoing fairydust 00:12
  for (let i = 0; i < 3; i += 1) {
    drawCrosshair(ctx, w * 0.14 + i * 12, h * 0.86, 3, MIST, 0.55);
    drawCrosshair(ctx, w * 0.80 + i * 12, h * 0.18, 3, KLEIN, 0.55);
  }
}

/* ============================================================================
   RENDERER REGISTRY & DIRECT-MANIPULATION MOUNT CONTROLLER
   ============================================================================ */
export const ARTWORK_RENDERERS = Object.freeze({
  slarp: drawSlarp,
  'fluted-glass': drawFlutedGlassArt,
  iris: drawIris,
  'design-canvas': drawDesignCanvasArt,
  mur: drawMur,
  adrouter: drawAdRouter,
  'chat-on-steroids': drawChatOnSteroids,
  'audio-mixing': drawAudioMixing,
  swapmemaybe: drawSwapMeMaybe,
  patchpilot: drawPatchPilot,
  convergecart: drawConvergeCart,
  'orbit-core': drawOrbitCore,
  'oanda-mcp': drawOandaMcp,
  hearthside: drawHearthside,
});

const DRAGGABLE_ARTWORKS = new Set(['iris', 'design-canvas', 'convergecart']);

export function mountProjectArtworks() {
  const canvases = Array.from(document.querySelectorAll('canvas[data-artwork]'));
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = mq.matches;
  let pageVisible = !document.hidden;

  const entries = new Map();
  const telemetryMap = {};
  let nextPulseId = 1;

  for (const canvas of canvases) {
    const key = canvas.dataset.artwork;
    const drawFn = ARTWORK_RENDERERS[key];
    if (!drawFn) continue;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) continue;

    const isDraggable = DRAGGABLE_ARTWORKS.has(key);
    if (isDraggable) {
      canvas.dataset.draggable = 'true';
    }

    const ioState = createDefaultIo(560, 320);
    const telemetry = {
      key,
      hoverCount: 0,
      moveCount: 0,
      clickCount: 0,
      hoverAlpha: 0,
      activePulses: 0,
    };
    telemetryMap[key] = telemetry;

    const item = {
      canvas,
      ctx,
      drawFn,
      key,
      isDraggable,
      section: canvas.closest('.project-page') || canvas,
      cssW: 0,
      cssH: 0,
      dpr: 1,
      inViewport: false,
      time: 2.35, // Expressive initial static frame
      rafId: 0,
      lastNow: 0,
      io: ioState,
      pointerId: null,
      downX: 0,
      downY: 0,
      dragDist: 0,
      lastMoveAt: 0,
      lastPulseAt: 0,
      telemetry,
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextW = Math.max(180, Math.round(rect.width || 560));
      const nextH = Math.max(140, Math.round(rect.height || 320));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (
        nextW === item.cssW &&
        nextH === item.cssH &&
        nextDpr === item.dpr &&
        canvas.width === Math.round(nextW * nextDpr)
      ) {
        return;
      }
      item.cssW = nextW;
      item.cssH = nextH;
      item.dpr = nextDpr;
      canvas.width = Math.round(nextW * nextDpr);
      canvas.height = Math.round(nextH * nextDpr);
      if (!item.io.active && item.io.hoverAlpha === 0) {
        item.io.x = nextW * 0.5;
        item.io.y = nextH * 0.5;
        item.io.rawX = nextW * 0.5;
        item.io.rawY = nextH * 0.5;
      }
    };

    const stepInteraction = (dt) => {
      const p = item.io;
      p.dt = dt;
      const targetHover = p.active ? 1 : 0;
      const hoverRate = targetHover > p.hoverAlpha ? 12 : 3.4;
      p.hoverAlpha += (targetHover - p.hoverAlpha) * (1 - Math.exp(-dt * hoverRate));
      if (targetHover === 0 && p.hoverAlpha < 0.002) p.hoverAlpha = 0;

      const follow = 1 - Math.exp(-dt * 20);
      p.x += (p.rawX - p.x) * follow;
      p.y += (p.rawY - p.y) * follow;
      p.nx = clamp(p.x / Math.max(1, item.cssW), 0, 1);
      p.ny = clamp(p.y / Math.max(1, item.cssH), 0, 1);

      const velDecay = Math.exp(-dt * 9);
      p.vx *= velDecay;
      p.vy *= velDecay;
      p.speed = Math.hypot(p.vx, p.vy);
      if (p.speed < 0.5) {
        p.vx = 0;
        p.vy = 0;
        p.speed = 0;
      }

      for (let i = p.pulses.length - 1; i >= 0; i -= 1) {
        p.pulses[i].age += dt;
        if (p.pulses[i].age >= p.pulses[i].maxAge) {
          p.pulses.splice(i, 1);
        }
      }

      telemetry.hoverAlpha = Number(p.hoverAlpha.toFixed(3));
      telemetry.activePulses = p.pulses.length;
    };

    const drawFrame = () => {
      resize();
      ctx.setTransform(item.dpr, 0, 0, item.dpr, 0, 0);
      ctx.clearRect(0, 0, item.cssW, item.cssH);
      drawFn(ctx, item.cssW, item.cssH, item.time, item.io);
      item.io.dragDx = 0;
      item.io.dragDy = 0;
      canvas.dataset.rendered = 'true';
    };

    const tick = (now) => {
      item.rafId = 0;
      if (!item.inViewport || !pageVisible || reducedMotion) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - item.lastNow) / 1000));
      item.lastNow = now;
      item.time += dt;
      stepInteraction(dt);
      drawFrame();
      item.rafId = window.requestAnimationFrame(tick);
    };

    const sync = () => {
      const active = item.inViewport && pageVisible && !reducedMotion;
      canvas.dataset.animating = String(active);
      if (active) {
        if (!item.rafId) {
          item.lastNow = performance.now();
          item.rafId = window.requestAnimationFrame(tick);
        }
      } else if (item.rafId) {
        window.cancelAnimationFrame(item.rafId);
        item.rafId = 0;
      }
    };

    const clientToLocal = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { lx: item.cssW * 0.5, ly: item.cssH * 0.5 };
      return {
        lx: clamp(((clientX - rect.left) / rect.width) * item.cssW, 0, item.cssW),
        ly: clamp(((clientY - rect.top) / rect.height) * item.cssH, 0, item.cssH),
      };
    };

    const pushPulse = (lx, ly) => {
      const now = performance.now();
      if (now - item.lastPulseAt < 60) return;
      item.lastPulseAt = now;
      item.io.rawX = lx;
      item.io.rawY = ly;
      item.io.x = lx;
      item.io.y = ly;
      item.io.nx = clamp(lx / Math.max(1, item.cssW), 0, 1);
      item.io.ny = clamp(ly / Math.max(1, item.cssH), 0, 1);
      item.io.clickCount += 1;
      telemetry.clickCount = item.io.clickCount;
      item.io.pulses.push({
        id: nextPulseId++,
        x: lx,
        y: ly,
        nx: item.io.nx,
        ny: item.io.ny,
        age: 0.016,
        maxAge: 1.4,
        seed: hash2(Math.round(lx), Math.round(ly) + item.io.clickCount),
      });
      if (item.io.pulses.length > 6) item.io.pulses.shift();
      telemetry.activePulses = item.io.pulses.length;
      drawFrame();
      sync();
    };

    canvas.addEventListener('pointerenter', (e) => {
      const { lx, ly } = clientToLocal(e.clientX, e.clientY);
      item.io.rawX = lx;
      item.io.rawY = ly;
      if (item.io.hoverAlpha < 0.05) {
        item.io.x = lx;
        item.io.y = ly;
      }
      item.io.active = true;
      item.lastMoveAt = performance.now();
      telemetry.hoverCount += 1;
    });

    canvas.addEventListener('pointermove', (e) => {
      const { lx, ly } = clientToLocal(e.clientX, e.clientY);
      const now = performance.now();
      const dt = Math.max(0.006, (now - (item.lastMoveAt || now - 16)) / 1000);
      item.lastMoveAt = now;

      const dx = lx - item.io.rawX;
      const dy = ly - item.io.rawY;
      item.io.rawX = lx;
      item.io.rawY = ly;
      item.io.active = true;
      item.io.vx = clamp(item.io.vx * 0.4 + (dx / dt) * 0.6, -1800, 1800);
      item.io.vy = clamp(item.io.vy * 0.4 + (dy / dt) * 0.6, -1800, 1800);
      item.io.speed = Math.hypot(item.io.vx, item.io.vy);
      telemetry.moveCount += 1;

      if (item.io.down && e.pointerId === item.pointerId) {
        item.dragDist = Math.max(item.dragDist, Math.hypot(e.clientX - item.downX, e.clientY - item.downY));
        if (item.dragDist >= 4) {
          item.io.dragging = true;
          item.io.dragDx += dx;
          item.io.dragDy += dy;
          if (isDraggable) {
            canvas.classList.add('is-grabbing');
          }
        }
      }

      if (item.io.hoverAlpha < 0.25) {
        item.io.hoverAlpha = 0.35;
      }
      item.io.x = lerp(item.io.x, lx, 0.55);
      item.io.y = lerp(item.io.y, ly, 0.55);
      item.io.nx = clamp(item.io.x / Math.max(1, item.cssW), 0, 1);
      item.io.ny = clamp(item.io.y / Math.max(1, item.cssH), 0, 1);
      telemetry.hoverAlpha = Number(item.io.hoverAlpha.toFixed(3));
      if (!item.rafId && item.inViewport && !reducedMotion) {
        drawFrame();
        sync();
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const { lx, ly } = clientToLocal(e.clientX, e.clientY);
      item.pointerId = e.pointerId;
      item.downX = e.clientX;
      item.downY = e.clientY;
      item.dragDist = 0;
      item.io.down = true;
      item.io.dragging = false;
      item.io.active = true;
      item.io.rawX = lx;
      item.io.rawY = ly;
      item.io.x = lx;
      item.io.y = ly;
      item.io.hoverAlpha = Math.max(item.io.hoverAlpha, 0.75);
      item.lastMoveAt = performance.now();
      if (isDraggable && e.pointerType === 'mouse') {
        canvas.classList.add('is-grabbing');
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    });

    const endPointer = (e) => {
      if (!item.io.down || (e && e.pointerId !== item.pointerId)) return;
      const cleanTap = e && e.type === 'pointerup' && item.dragDist < 5;
      item.io.down = false;
      item.io.dragging = false;
      item.pointerId = null;
      canvas.classList.remove('is-grabbing');
      if (cleanTap) {
        const { lx, ly } = clientToLocal(e.clientX, e.clientY);
        pushPulse(lx, ly);
      }
      if (e && e.pointerType !== 'mouse') {
        item.io.active = false;
      }
    };

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('pointerleave', () => {
      if (!item.io.down) {
        item.io.active = false;
      }
    });

    canvas.addEventListener('click', (e) => {
      if (item.dragDist >= 5) return;
      const { lx, ly } = clientToLocal(e.clientX, e.clientY);
      pushPulse(lx, ly);
    });

    item.drawFrame = drawFrame;
    item.sync = sync;
    entries.set(item.section, item);

    // Render crisp initial frame immediately so scrolling/screenshots never see a blank canvas
    drawFrame();
  }

  const ro = new ResizeObserver((roEntries) => {
    for (const entry of roEntries) {
      const canvas = entry.target;
      const sec = canvas.closest('.project-page') || canvas;
      const item = entries.get(sec);
      if (item) item.drawFrame();
    }
  });
  for (const item of entries.values()) {
    ro.observe(item.canvas);
  }

  const ioObserver = new IntersectionObserver(
    (ioEntries) => {
      for (const entry of ioEntries) {
        const item = entries.get(entry.target);
        if (!item) continue;
        item.inViewport = entry.isIntersecting;
        if (item.inViewport) item.drawFrame();
        item.sync();
      }
    },
    { rootMargin: '80px 0px', threshold: 0.02 },
  );
  for (const sec of entries.keys()) {
    ioObserver.observe(sec);
  }

  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    for (const item of entries.values()) item.sync();
  });

  mq.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    for (const item of entries.values()) {
      item.drawFrame();
      item.sync();
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      for (const item of entries.values()) item.drawFrame();
    });
  }

  window.__projectArtworksCount = entries.size;
  window.__projectArtworksState = telemetryMap;
  return { count: entries.size };
}
