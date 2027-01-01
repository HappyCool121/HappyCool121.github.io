/**
 * 3D Articulated Human Osteological Skull & Cephalometric Model (v10.1)
 *
 * Anatomically sculpted multi-part 3D osteology mesh built for 05 · CranioCalib
 * (hidden-surface Z-sorted opaque dark-core chiaroscuro rendering):
 *   1. Neurocranium & Viscerocranium (smooth central-difference normals with zero
 *      midline crease; rounded frontal bone, superciliary brow arches, dished
 *      temporal fossa, broad parietal bosses / Euryon, full occipital curve /
 *      Opisthocranion, mastoid process, recessed external acoustic meatus / Porion,
 *      tilted sub-rectangular deeply recessed bony orbits, crisp projecting nasal
 *      bones -> Rhinion, recessed inverted-heart piriform nasal aperture + sharp
 *      Anterior Nasal Spine, broad sculpted malar/zygomatic prominence sweeping
 *      inward along the zygomaticomaxillary buttress & canine fossa to a narrow
 *      horseshoe maxillary alveolar arch)
 *   2. Recessed Bony Nasal Septum (Vomer) inside dark piriform cavity
 *   3. Paired Sculpted 3D Zygomatic Arches integrated smoothly into the malar
 *      cheekbone and sweeping posteriorly to the temporal root above Porion
 *   4. Articulated Separate 3D Mandible (Condylion, sigmoid notch, coronoid process
 *      tucked behind zygomatic arch, broad solid vertical ramus, crisp ~124 deg
 *      Gonion jaw angle, tapered mandibular body, triangular mental protuberance
 *      Pogonion / Menton)
 *   5. Restrained, anatomically proportioned 3D Upper & Lower Dental Arcade
 *      in warm muted bone-enamel along a natural occlusal curve
 *   6. Subtle visibility-culled osteological contours (beveled orbital & piriform
 *      margins, hairline coronal/sagittal sutures, temporal lines, zygomatic &
 *      mandibular ridges)
 *   7. 11 canonical 3D osteological cephalometric landmarks (15 bilateral nodes)
 *      with anatomy-aware callout anchor vectors so labels never collide with
 *      sockets or cephalometric planes
 */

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

function gauss(v, m, s) {
  const d = (v - m) / s;
  return Math.exp(-d * d);
}

// Smooth C2 absolute value avoiding normal discontinuity cusps at x = 0
function smoothAbs(x, eps = 0.018) {
  return Math.sqrt(x * x + eps * eps) - eps;
}

/**
 * Signed distance field for tilted sub-rectangular / rounded-trapezoid bony orbit
 * in frontal (|x|, y) coordinates. Negative inside socket, 0 on bony orbital margin.
 */
function evalOrbitSDF(absX, y) {
  const ox0 = 0.252;
  const oy0 = 0.146;
  const tilt = 0.115; // ~6.6 deg natural downward-outward human orbital cant
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const dx = absX - ox0;
  const dy = y - oy0;
  const lx = dx * ct - dy * st;
  const ly = dx * st + dy * ct;

  const rx = 0.144;
  // Subtle rounded-trapezoid flare laterally & flatter medial lacrimal margin
  const ry = 0.110 * (1.0 + 0.095 * clamp(lx / 0.14, -1, 1) - 0.035 * clamp(ly / 0.11, -1, 1));
  const p = 3.25;
  const ux = Math.abs(lx) / rx;
  const uy = Math.abs(ly) / ry;
  return Math.pow(Math.pow(ux, p) + Math.pow(uy, p), 1 / p) - 1.0;
}

/**
 * Half-width of the inverted-heart / pear-shaped piriform nasal aperture at height y.
 */
function evalPiriformHalfWidth(y) {
  if (y >= 0.056 || y <= -0.228) return 0;
  const ny = clamp((0.054 - y) / 0.278, 0, 1);
  const lobe = Math.pow(Math.sin(Math.pow(ny, 0.70) * Math.PI), 0.74);
  const pear = 0.22 + 0.84 * smoothstep(0.0, 0.64, ny);
  return 0.122 * lobe * pear;
}

/**
 * Evaluate exact 3D cranium + upper facial skeleton vertex (x, y, z) plus osteological
 * cavity/shading metadata at parametric coordinates u in [0, 1], theta in [-pi, +pi].
 */
export function evalCraniumSurface(u, theta) {
  const absT = smoothAbs(theta, 0.025);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Smooth anatomical inferior margin of the cranium:
  // anterior alveolar arch (-0.352) extending smoothly through molar tuberosity (-0.315)
  // -> sharp rise behind molars into infratemporal arch (-0.095) -> mastoid (-0.235) -> occiput (-0.155)
  const yBot =
    -0.155 -
    0.197 * smoothstep(1.06, 0.56, absT) +
    0.072 * gauss(absT, 1.32, 0.24) -
    0.086 * gauss(absT, 2.02, 0.20);

  const uRim = 0.82;
  let y;
  let baseShrink = 1.0;
  if (u <= uRim) {
    const s = u / uRim;
    const maxAng = 1.98;
    const yArc = (1.0 - Math.cos(s * maxAng)) / (1.0 - Math.cos(maxAng));
    y = 0.96 - (0.96 - yBot) * yArc;
  } else {
    const fBase = (u - uRim) / (1.0 - uRim);
    y = lerp(yBot, -0.14, smoothstep(0, 1, fBase));
    baseShrink = Math.cos(fBase * Math.PI * 0.5);
  }

  // Smooth hemispherical neurocranial dome above brow line (y > +0.34)
  const vaultT = clamp((y - 0.34) / 0.62, 0, 1);
  const vaultRad = Math.sqrt(Math.max(0.0005, 1.0 - vaultT * vaultT));
  const envScale = vaultRad * baseShrink;

  // Posterior cranial vault center shifting smoothly forward into the maxillary horseshoe
  const zCenter =
    -0.12 +
    0.135 * smoothstep(0.18, -0.26, y) * smoothstep(1.30, 0.22, absT) -
    0.028 * smoothstep(0.45, 0.92, y);

  // 1. Transverse half-breadth rx:
  //    smooth cranial vault (Euryon ~0.605) -> dished temporal fossa (~0.505)
  //    -> broad sculpted malar cheek (~0.535) -> decisive inward sweep to narrow maxilla (~0.315)
  const parietalBoss = 0.038 * gauss(y, 0.44, 0.24) * gauss(absT, 1.94, 0.48);
  const frontalNarrow = -0.068 * smoothstep(0.22, 0.58, y) * smoothstep(1.18, 0.30, absT);
  const temporalFossa = -0.095 * gauss(y, 0.24, 0.175) * gauss(absT, 1.15, 0.26);
  const malarButtress = 0.082 * gauss(y, 0.022, 0.092) * gauss(absT, 0.78, 0.22);
  const mastoidBump = 0.036 * gauss(y, -0.145, 0.078) * gauss(absT, 2.02, 0.16);
  const canineFossa = -0.052 * gauss(y, -0.155, 0.085) * gauss(absT, 0.56, 0.22);
  const meatusCavity = gauss(y, 0.020, 0.034) * gauss(absT, 1.72, 0.065);

  // Smooth inward taper under cheekbones & under the infratemporal floor (preserving solid posterior maxilla)
  const maxillaTaper =
    1.0 - 0.39 * smoothstep(0.03, -0.24, y) * smoothstep(1.48, 0.42, absT);
  const infraTempPinch =
    1.0 - 0.16 * smoothstep(0.05, -0.14, y) * gauss(absT, 1.32, 0.30);
  const occiputBaseTaper =
    1.0 - 0.24 * smoothstep(0.16, -0.18, y) * smoothstep(1.75, 2.75, absT);

  const rxBase =
    (0.585 * maxillaTaper * infraTempPinch * occiputBaseTaper +
      parietalBoss +
      frontalNarrow +
      temporalFossa +
      malarButtress +
      mastoidBump +
      canineFossa -
      0.065 * meatusCavity) *
    envScale;

  // 2. Sagittal depth rz: noble steep forehead, full occiput, concave subspinale & forward maxilla
  const rzFrontBase =
    0.725 -
    0.050 * smoothstep(0.36, 0.76, y) +
    0.030 * gauss(y, -0.285, 0.105) * smoothstep(0.62, 0.0, absT) -
    0.018 * gauss(y, -0.245, 0.042) * smoothstep(0.45, 0.0, absT) - // subtle subspinale A-point concavity
    0.046 * gauss(y, -0.155, 0.088) * gauss(absT, 0.56, 0.22);
  const rzBackBase =
    0.760 +
    0.030 * gauss(y, 0.26, 0.24) -
    0.225 * smoothstep(0.16, -0.18, y);

  const rzBase = (cosT >= 0 ? rzFrontBase : rzBackBase) * envScale;

  let x = rxBase * sinT;
  let z = zCenter + rzBase * cosT;

  let orbitCavity = 0;
  let nasalCavity = 0;
  const temporalAO = gauss(y, 0.24, 0.18) * gauss(absT, 1.15, 0.26);
  const subMalarAO = gauss(y, -0.16, 0.09) * gauss(absT, 0.62, 0.22);

  // 3. Anterior osteological relief evaluated smoothly in frontal (|x|, y) coordinates
  const frontFade = smoothstep(0.06, 0.34, cosT) * smoothstep(0.86, 0.79, u);
  if (frontFade > 0.001) {
    const absX = Math.abs(x);
    const sAbsX = smoothAbs(x, 0.022);

    // 3a. Glabella & smooth superciliary brow arches sweeping cleanly into stout lateral orbital pillar
    const glabella = 0.056 * gauss(y, 0.338, 0.064) * gauss(sAbsX, 0.0, 0.110);
    const browRidge =
      0.046 * gauss(y, 0.312 - 0.042 * sAbsX, 0.048) * gauss(sAbsX, 0.195, 0.165);
    const lateralPillar =
      0.038 * gauss(y, 0.160, 0.118) * gauss(sAbsX, 0.425, 0.046);

    // 3b. Concave Nasion saddle & crisp projecting nasal bones -> sharp Rhinion overhang
    const nasionDip = -0.054 * gauss(y, 0.235, 0.040) * gauss(sAbsX, 0.0, 0.082);
    const nasalBridge =
      0.132 *
      smoothstep(0.244, 0.070, y) *
      smoothstep(0.034, 0.068, y) *
      gauss(sAbsX, 0.0, 0.052 + 0.018 * smoothstep(0.22, 0.06, y));

    // 3c. Deeply recessed sub-rectangular bony orbits + sculpted beveled orbital rims
    const dOrb = evalOrbitSDF(absX, y);
    const orbRecess = smoothstep(0.05, -0.26, dOrb);
    const orbRimLip = 0.032 * Math.exp(-Math.pow((dOrb - 0.09) / 0.155, 2));
    orbitCavity = smoothstep(0.015, -0.19, dOrb) * frontFade;

    // 3d. Deeply recessed inverted-heart piriform nasal cavity + sharp Anterior Nasal Spine (ANS)
    const wPir = evalPiriformHalfWidth(y);
    let pirRecess = 0;
    let pirRimLip = 0;
    if (wPir > 0.008) {
      const pirNorm = absX / wPir;
      const ny = clamp((0.054 - y) / 0.278, 0, 1);
      const ansCut = smoothstep(0.78, 0.98, ny) * gauss(sAbsX, 0.0, 0.030);
      const inside =
        smoothstep(1.06, 0.72, pirNorm) *
        smoothstep(0.056, 0.020, y) *
        smoothstep(-0.228, -0.192, y);
      pirRecess = clamp(inside - ansCut * 0.95, 0, 1);
      pirRimLip =
        0.022 *
        Math.exp(-Math.pow((pirNorm - 1.08) / 0.20, 2)) *
        smoothstep(0.054, 0.012, y) *
        smoothstep(-0.232, -0.184, y);
      nasalCavity = pirRecess * frontFade;
    }
    const ansSpur = 0.072 * gauss(y, -0.218, 0.022) * gauss(sAbsX, 0.0, 0.026);

    // 3e. Prominent sculpted malar / zygomatic body smoothly bridging lateral orbit to zygomatic arch
    const malarBody = 0.056 * gauss(y, 0.015, 0.076) * gauss(sAbsX, 0.430, 0.105);

    // 3f. Subtle alveolar canine & incisor root eminences along upper maxilla
    const canineJugae = 0.016 * gauss(y, -0.285, 0.052) * gauss(sAbsX, 0.125, 0.034);
    const incisorJugae = 0.012 * gauss(y, -0.292, 0.050) * gauss(sAbsX, 0.042, 0.038);

    const dz =
      glabella +
      browRidge +
      lateralPillar +
      nasionDip +
      nasalBridge +
      orbRimLip -
      0.245 * orbRecess +
      pirRimLip -
      0.255 * pirRecess +
      ansSpur +
      malarBody +
      canineJugae +
      incisorJugae;

    z += dz * frontFade;
    x += (malarBody * 0.48 + lateralPillar * 0.22) * Math.sign(sinT || 1) * frontFade;
  }

  return {
    x,
    y,
    z,
    cavity: clamp(Math.max(orbitCavity, nasalCavity, meatusCavity * 0.92), 0, 1),
    orbitCavity,
    nasalCavity,
    meatusCavity,
    ao: clamp(temporalAO * 0.28 + subMalarAO * 0.24, 0, 0.40),
  };
}

function normalize3(vx, vy, vz) {
  const l = Math.hypot(vx, vy, vz) || 1;
  return [vx / l, vy / l, vz / l];
}

function cross3(ax, ay, az, bx, by, bz) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function pushOrientedQuad(quads, p0, p1, p2, p3, refPt, meta) {
  const e1x = p1.x - p0.x;
  const e1y = p1.y - p0.y;
  const e1z = p1.z - p0.z;
  const e2x = p3.x - p0.x;
  const e2y = p3.y - p0.y;
  const e2z = p3.z - p0.z;
  let [nx, ny, nz] = cross3(e1x, e1y, e1z, e2x, e2y, e2z);
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-7) return;
  nx /= len;
  ny /= len;
  nz /= len;

  const mx = (p0.x + p1.x + p2.x + p3.x) * 0.25;
  const my = (p0.y + p1.y + p2.y + p3.y) * 0.25;
  const mz = (p0.z + p1.z + p2.z + p3.z) * 0.25;

  if (refPt) {
    const dot = nx * (mx - refPt.x) + ny * (my - refPt.y) + nz * (mz - refPt.z);
    if (dot < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
      quads.push({
        verts: [p0, p3, p2, p1],
        n: [nx, ny, nz],
        avgY: my,
        ...meta,
      });
      return;
    }
  }

  quads.push({
    verts: [p0, p1, p2, p3],
    n: [nx, ny, nz],
    avgY: my,
    ...meta,
  });
}

/**
 * Build paired sculpted 3D Zygomatic Arches integrated organically into the malar cheek
 * and sweeping posteriorly through Zygion (+-0.575, +0.024, +0.16) to the temporal root
 * above Porion (proportions calibrated so arch hugs the skull naturally — never pokes out).
 */
function buildZygomaticArches(quads) {
  const spineCtrl = [
    { x: 0.415, y: 0.014, z: 0.455, hh: 0.072, ht: 0.040 }, // broad anterior malar fusion
    { x: 0.502, y: 0.014, z: 0.365, hh: 0.058, ht: 0.032 }, // malar shoulder
    { x: 0.556, y: 0.020, z: 0.255, hh: 0.045, ht: 0.025 }, // approaching Zygion
    { x: 0.574, y: 0.026, z: 0.140, hh: 0.038, ht: 0.022 }, // Zygion lateral apex
    { x: 0.562, y: 0.034, z: 0.015, hh: 0.035, ht: 0.020 }, // mid arch bridge
    { x: 0.534, y: 0.045, z: -0.088, hh: 0.036, ht: 0.021 }, // posterior root
    { x: 0.492, y: 0.054, z: -0.172, hh: 0.042, ht: 0.024 }, // temporal fusion above Porion
  ];

  const ringSegs = 6;
  for (const side of [-1, 1]) {
    const rings = [];
    const centers = [];
    for (let i = 0; i < spineCtrl.length; i += 1) {
      const s = spineCtrl[i];
      const cx = side * s.x;
      const cy = s.y;
      const cz = s.z;
      centers.push({ x: cx, y: cy, z: cz });

      const prev = spineCtrl[Math.max(0, i - 1)];
      const next = spineCtrl[Math.min(spineCtrl.length - 1, i + 1)];
      const tx = side * (next.x - prev.x);
      const tz = next.z - prev.z;
      let ox = -tz;
      let oz = tx;
      if (ox * side < 0) {
        ox = -ox;
        oz = -oz;
      }
      const ol = Math.hypot(ox, oz) || 1;
      ox /= ol;
      oz /= ol;

      const ring = [];
      for (let j = 0; j < ringSegs; j += 1) {
        const a = (j / ringSegs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        ring.push({
          x: cx + ox * ca * s.ht,
          y: cy + sa * s.hh,
          z: cz + oz * ca * s.ht,
        });
      }
      rings.push(ring);
    }

    for (let i = 0; i < rings.length - 1; i += 1) {
      const rA = rings[i];
      const rB = rings[i + 1];
      const mid = {
        x: (centers[i].x + centers[i + 1].x) * 0.5,
        y: (centers[i].y + centers[i + 1].y) * 0.5,
        z: (centers[i].z + centers[i + 1].z) * 0.5,
      };
      for (let j = 0; j < ringSegs; j += 1) {
        const jn = (j + 1) % ringSegs;
        pushOrientedQuad(quads, rA[j], rB[j], rB[jn], rA[jn], mid, {
          part: 'zygoma',
          cavity: 0,
          ao: 0.02,
          r: i,
          c: j,
        });
      }
    }
  }
}

/**
 * Build delicate recessed bony Nasal Septum (Vomer) inside dark piriform cavity.
 */
function buildNasalSeptum(quads) {
  const yStops = [0.025, -0.055, -0.135, -0.205];
  const zFront = [0.585, 0.590, 0.605, 0.625];
  const zBack = [0.460, 0.455, 0.455, 0.470];
  const halfW = 0.008;

  for (let i = 0; i < yStops.length - 1; i += 1) {
    const y0 = yStops[i];
    const y1 = yStops[i + 1];
    pushOrientedQuad(
      quads,
      { x: -halfW, y: y0, z: zFront[i] },
      { x: halfW, y: y0, z: zFront[i] },
      { x: halfW, y: y1, z: zFront[i + 1] },
      { x: -halfW, y: y1, z: zFront[i + 1] },
      { x: 0, y: (y0 + y1) * 0.5, z: 0.45 },
      { part: 'septum', cavity: 0.20, ao: 0.30, r: i, c: 0 },
    );
    for (const side of [-1, 1]) {
      pushOrientedQuad(
        quads,
        { x: side * halfW, y: y0, z: zFront[i] },
        { x: side * halfW, y: y0, z: zBack[i] },
        { x: side * halfW, y: y1, z: zBack[i + 1] },
        { x: side * halfW, y: y1, z: zFront[i + 1] },
        { x: 0, y: (y0 + y1) * 0.5, z: 0.52 },
        { part: 'septum', cavity: 0.28, ao: 0.38, r: i, c: side > 0 ? 1 : 2 },
      );
    }
  }
}

/**
 * Build Articulated Separate 3D Mandible (Condylion -> Sigmoid Notch -> Coronoid ->
 * Broad Solid Vertical Ramus -> Gonion -> Tapered Body -> Mental Protuberance / Pogonion / Menton).
 */
function buildMandibleMesh(quads) {
  const halfStations = [
    // k=0: Midline symphysis (Menton / Pogonion / Infradentale)
    { bx: 0.000, by: -0.875, bz: 0.545, tx: 0.000, ty: -0.538, tz: 0.585, thick: 0.058, chin: 1.00 },
    // k=1: Lateral mental tubercle
    { bx: 0.095, by: -0.862, bz: 0.532, tx: 0.088, ty: -0.540, tz: 0.570, thick: 0.056, chin: 0.72 },
    // k=2: Canine body
    { bx: 0.185, by: -0.822, bz: 0.478, tx: 0.168, ty: -0.542, tz: 0.515, thick: 0.054, chin: 0.25 },
    // k=3: Premolar / mental foramen
    { bx: 0.275, by: -0.764, bz: 0.382, tx: 0.242, ty: -0.538, tz: 0.425, thick: 0.052, chin: 0.0 },
    // k=4: First molar body
    { bx: 0.348, by: -0.704, bz: 0.258, tx: 0.308, ty: -0.514, tz: 0.315, thick: 0.052, chin: 0.0 },
    // k=5: Second molar / antegonial body rising smoothly into ramus
    { bx: 0.405, by: -0.638, bz: 0.115, tx: 0.358, ty: -0.468, tz: 0.220, thick: 0.050, chin: 0.0 },
    // k=6: Gonion jaw angle (~124 deg!)
    { bx: 0.442, by: -0.558, bz: -0.072, tx: 0.398, ty: -0.376, tz: 0.168, thick: 0.046, chin: 0.0 },
    // k=7: Lower posterior ramus
    { bx: 0.452, by: -0.452, bz: -0.086, tx: 0.418, ty: -0.298, tz: 0.158, thick: 0.040, chin: 0.0 },
    // k=8: Mid vertical ramus (broad solid plate in lateral view)
    { bx: 0.460, by: -0.332, bz: -0.088, tx: 0.432, ty: -0.205, tz: 0.152, thick: 0.038, chin: 0.0 },
    // k=9: Upper ramus (below sigmoid notch)
    { bx: 0.466, by: -0.212, bz: -0.084, tx: 0.444, ty: -0.142, tz: 0.098, thick: 0.036, chin: 0.0 },
    // k=10: Condylar neck
    { bx: 0.472, by: -0.108, bz: -0.084, tx: 0.456, ty: -0.086, tz: 0.015, thick: 0.036, chin: 0.0 },
    // k=11: Sub-condylar head
    { bx: 0.476, by: -0.034, bz: -0.092, tx: 0.466, ty: -0.018, tz: -0.030, thick: 0.044, chin: 0.0 },
    // k=12: Condylion TMJ articular cap
    { bx: 0.476, by: 0.008, bz: -0.082, tx: 0.472, ty: 0.014, tz: -0.052, thick: 0.038, chin: 0.0 },
  ];

  const fullStations = [];
  for (let k = halfStations.length - 1; k >= 1; k -= 1) {
    const s = halfStations[k];
    fullStations.push({ ...s, side: -1, bx: -s.bx, tx: -s.tx, k });
  }
  fullStations.push({ ...halfStations[0], side: 0, k: 0 });
  for (let k = 1; k < halfStations.length; k += 1) {
    const s = halfStations[k];
    fullStations.push({ ...s, side: 1, k });
  }

  const rings = [];
  const centers = [];
  for (let i = 0; i < fullStations.length; i += 1) {
    const st = fullStations[i];
    const cx = (st.bx + st.tx) * 0.5;
    const cy = (st.by + st.ty) * 0.5;
    const cz = (st.bz + st.tz) * 0.5;
    centers.push({ x: cx, y: cy, z: cz });

    const prev = fullStations[Math.max(0, i - 1)];
    const next = fullStations[Math.min(fullStations.length - 1, i + 1)];
    let ox;
    let oz;
    if (st.k >= 7) {
      ox = st.side * 0.97;
      oz = -0.22;
    } else {
      const mx0 = (prev.bx + prev.tx) * 0.5;
      const mz0 = (prev.bz + prev.tz) * 0.5;
      const mx1 = (next.bx + next.tx) * 0.5;
      const mz1 = (next.bz + next.tz) * 0.5;
      const dtx = mx1 - mx0;
      const dtz = mz1 - mz0;
      ox = dtz;
      oz = -dtx;
      if (ox * cx + oz * (cz - 0.14) < 0) {
        ox = -ox;
        oz = -oz;
      }
      const ol = Math.hypot(ox, oz) || 1;
      ox /= ol;
      oz /= ol;
    }

    const th = st.thick;
    const pAt = (f, outAmt) => ({
      x: lerp(st.bx, st.tx, f) + ox * outAmt,
      y: lerp(st.by, st.ty, f),
      z: lerp(st.bz, st.tz, f) + oz * outAmt,
    });

    const pogPush = st.chin * 0.048;
    const sulcusCut = st.chin * -0.022;

    const ring = [
      pAt(0.00, th * 0.10),
      pAt(0.14, th * 0.64 + pogPush * 0.65),
      pAt(0.32, th * 0.82 + pogPush),
      pAt(0.68, th * 0.58 + sulcusCut),
      pAt(1.00, th * 0.16),
      pAt(0.72, -th * 0.44),
      pAt(0.34, -th * 0.58),
      pAt(0.10, -th * 0.36),
    ];
    rings.push(ring);
  }

  const ringLen = 8;
  for (let i = 0; i < rings.length - 1; i += 1) {
    const rA = rings[i];
    const rB = rings[i + 1];
    const mid = {
      x: (centers[i].x + centers[i + 1].x) * 0.5,
      y: (centers[i].y + centers[i + 1].y) * 0.5,
      z: (centers[i].z + centers[i + 1].z) * 0.5,
    };
    for (let j = 0; j < ringLen; j += 1) {
      const jn = (j + 1) % ringLen;
      const isLingual = j >= 4 && j <= 6;
      pushOrientedQuad(quads, rA[j], rB[j], rB[jn], rA[jn], mid, {
        part: 'mandible',
        cavity: isLingual ? 0.35 : 0,
        ao: isLingual ? 0.38 : 0.02,
        r: i,
        c: j,
      });
    }
  }

  for (const idx of [0, rings.length - 1]) {
    const r = rings[idx];
    const ctr = centers[idx];
    const topCap = { x: ctr.x, y: ctr.y + 0.022, z: ctr.z };
    for (let j = 0; j < ringLen; j += 1) {
      const jn = (j + 1) % ringLen;
      pushOrientedQuad(quads, r[j], r[jn], topCap, topCap, { x: ctr.x, y: ctr.y - 0.05, z: ctr.z }, {
        part: 'mandible',
        cavity: 0,
        ao: 0.10,
        r: idx,
        c: j,
      });
    }
  }

  // Paired triangular Coronoid Processes tucking cleanly behind the Zygomatic Arch
  for (const side of [-1, 1]) {
    const pAnt = { x: side * 0.432, y: -0.210, z: 0.152 };
    const pNotch = { x: side * 0.444, y: -0.132, z: 0.078 };
    const pApex = { x: side * 0.438, y: -0.015, z: 0.140 };
    const pMidBase = { x: side * 0.440, y: -0.172, z: 0.115 };
    const out = side * 0.015;
    const refIn = { x: side * 0.35, y: -0.12, z: 0.11 };
    const refOut = { x: side * 0.51, y: -0.12, z: 0.11 };

    pushOrientedQuad(
      quads,
      { x: pAnt.x + out, y: pAnt.y, z: pAnt.z },
      { x: pMidBase.x + out, y: pMidBase.y, z: pMidBase.z },
      { x: pNotch.x + out, y: pNotch.y, z: pNotch.z },
      { x: pApex.x + out, y: pApex.y, z: pApex.z },
      refIn,
      { part: 'mandible', cavity: 0, ao: 0.20, r: 99, c: side > 0 ? 1 : 0 },
    );
    pushOrientedQuad(
      quads,
      { x: pAnt.x - out, y: pAnt.y, z: pAnt.z },
      { x: pApex.x - out, y: pApex.y, z: pApex.z },
      { x: pNotch.x - out, y: pNotch.y, z: pNotch.z },
      { x: pMidBase.x - out, y: pMidBase.y, z: pMidBase.z },
      refOut,
      { part: 'mandible', cavity: 0.26, ao: 0.36, r: 100, c: side > 0 ? 1 : 0 },
    );
  }
}

/**
 * Build restrained, anatomically proportioned 3D Upper & Lower Dental Arcade
 * seated cleanly between the maxillary and mandibular alveolar processes.
 */
function buildDentalArcade(quads) {
  const upperSpecs = [
    { a0: 0.012, a1: 0.168, hCrown: 0.112, zBulge: 0.012 }, // I1
    { a0: 0.180, a1: 0.312, hCrown: 0.104, zBulge: 0.008 }, // I2
    { a0: 0.326, a1: 0.478, hCrown: 0.114, zBulge: 0.014 }, // C
    { a0: 0.494, a1: 0.654, hCrown: 0.100, zBulge: 0.008 }, // P1
    { a0: 0.670, a1: 0.840, hCrown: 0.094, zBulge: 0.006 }, // P2
    { a0: 0.858, a1: 1.075, hCrown: 0.088, zBulge: 0.005 }, // M1
    { a0: 1.095, a1: 1.320, hCrown: 0.084, zBulge: 0.004 }, // M2 (closes posterior buccal gap!)
  ];
  const lowerSpecs = [
    { a0: 0.010, a1: 0.128, hCrown: 0.102, zBulge: 0.008 }, // i1
    { a0: 0.142, a1: 0.268, hCrown: 0.102, zBulge: 0.008 }, // i2
    { a0: 0.284, a1: 0.432, hCrown: 0.108, zBulge: 0.012 }, // c
    { a0: 0.448, a1: 0.618, hCrown: 0.096, zBulge: 0.008 }, // p1
    { a0: 0.634, a1: 0.812, hCrown: 0.090, zBulge: 0.006 }, // p2
    { a0: 0.832, a1: 1.055, hCrown: 0.086, zBulge: 0.005 }, // m1
    { a0: 1.075, a1: 1.300, hCrown: 0.082, zBulge: 0.004 }, // m2 (closes posterior buccal gap!)
  ];

  const archPoint = (ang, rx, rz, zCtr, y) => ({
    x: rx * Math.sin(ang),
    y,
    z: zCtr + rz * Math.cos(ang),
  });

  const addArch = (specs, isUpper) => {
    const rx = isUpper ? 0.312 : 0.294;
    const rz = isUpper ? 0.376 : 0.356;
    const zCtr = 0.254;
    const baseDepth = 0.052;

    for (const side of [-1, 1]) {
      for (let ti = 0; ti < specs.length; ti += 1) {
        const sp = specs[ti];
        const angA = side * sp.a0;
        const angB = side * sp.a1;
        const angMid = (angA + angB) * 0.5;
        const absAng = Math.abs(angMid);

        const spee = 0.036 * smoothstep(0.35, 1.25, absAng);
        const yGum = isUpper ? -0.340 + spee * 0.72 : -0.540 + spee * 0.62;
        const yOcc = isUpper ? yGum - sp.hCrown : yGum + sp.hCrown;

        const rOut = 1.0 + sp.zBulge;
        const rIn = 1.0 - baseDepth / rx;

        const g0 = archPoint(angA, rx * rOut, rz * rOut, zCtr, yGum);
        const g1 = archPoint(angB, rx * rOut, rz * rOut, zCtr, yGum);
        const o0 = archPoint(angA, rx * (rOut - 0.014), rz * (rOut - 0.014), zCtr, yOcc);
        const o1 = archPoint(angB, rx * (rOut - 0.014), rz * (rOut - 0.014), zCtr, yOcc);

        const ig0 = archPoint(angA, rx * rIn, rz * rIn, zCtr, yGum);
        const ig1 = archPoint(angB, rx * rIn, rz * rIn, zCtr, yGum);
        const io0 = archPoint(angA, rx * rIn, rz * rIn, zCtr, yOcc);
        const io1 = archPoint(angB, rx * rIn, rz * rIn, zCtr, yOcc);

        const refInner = { x: 0, y: (yGum + yOcc) * 0.5, z: zCtr + 0.05 };
        const buccalAO = 0.06 + smoothstep(0.55, 1.28, absAng) * 0.34;

        pushOrientedQuad(quads, g0, g1, o1, o0, refInner, {
          part: 'tooth',
          isUpper,
          cavity: 0,
          ao: buccalAO,
          r: ti,
          c: side > 0 ? 1 : 0,
        });
        pushOrientedQuad(
          quads,
          o0,
          o1,
          io1,
          io0,
          { x: (g0.x + g1.x) * 0.5, y: yGum, z: (g0.z + g1.z) * 0.5 },
          {
            part: 'tooth',
            isUpper,
            cavity: 0.16,
            ao: buccalAO + 0.16,
            r: ti,
            c: 2,
          },
        );
        pushOrientedQuad(
          quads,
          g1,
          ig1,
          io1,
          o1,
          { x: (g0.x + ig0.x) * 0.5, y: (yGum + yOcc) * 0.5, z: (g0.z + ig0.z) * 0.5 },
          {
            part: 'tooth',
            isUpper,
            cavity: 0.20,
            ao: buccalAO + 0.20,
            r: ti,
            c: 3,
          },
        );
      }
    }
  };

  addArch(upperSpecs, true);
  addArch(lowerSpecs, false);
}

let CACHED_SKULL_MODEL = null;

export function getCranioSkullModel() {
  if (CACHED_SKULL_MODEL) return CACHED_SKULL_MODEL;

  const uList = [];
  for (let i = 0; i <= 10; i += 1) {
    uList.push(0.010 + (i / 10) * 0.310);
  }
  for (let i = 1; i <= 22; i += 1) {
    uList.push(0.320 + (i / 22) * 0.500);
  }
  for (let i = 1; i <= 6; i += 1) {
    uList.push(0.820 + (i / 6) * 0.172);
  }

  const halfTheta = [];
  for (let i = 0; i <= 18; i += 1) {
    halfTheta.push((i / 18) * 0.90);
  }
  for (let i = 1; i <= 8; i += 1) {
    halfTheta.push(0.90 + (i / 8) * 1.12);
  }
  for (let i = 1; i <= 6; i += 1) {
    halfTheta.push(2.02 + (i / 6) * (Math.PI - 2.02));
  }

  const thetaList = [];
  for (let i = halfTheta.length - 1; i >= 1; i -= 1) {
    thetaList.push(-halfTheta[i]);
  }
  thetaList.push(0);
  for (let i = 1; i < halfTheta.length - 1; i += 1) {
    thetaList.push(halfTheta[i]);
  }

  const nRows = uList.length;
  const nCols = thetaList.length;
  const craniumVerts = [];
  const craniumNormals = [];
  const du = 0.004;
  const dt = 0.008;

  for (let r = 0; r < nRows; r += 1) {
    const u = uList[r];
    for (let c = 0; c < nCols; c += 1) {
      const th = thetaList[c];
      const p = evalCraniumSurface(u, th);
      // Central finite differences guarantee zero normal kink along the sagittal midline (theta = 0)
      const pu1 = evalCraniumSurface(Math.min(0.996, u + du), th);
      const pu0 = evalCraniumSurface(Math.max(0.004, u - du), th);
      const pt1 = evalCraniumSurface(u, th + dt);
      const pt0 = evalCraniumSurface(u, th - dt);
      const [nx, ny, nz] = normalize3(
        (pu1.y - pu0.y) * (pt1.z - pt0.z) - (pu1.z - pu0.z) * (pt1.y - pt0.y),
        (pu1.z - pu0.z) * (pt1.x - pt0.x) - (pu1.x - pu0.x) * (pt1.z - pt0.z),
        (pu1.x - pu0.x) * (pt1.y - pt0.y) - (pu1.y - pu0.y) * (pt1.x - pt0.x),
      );
      craniumVerts.push({ ...p, u, theta: th, r, c });
      craniumNormals.push([nx, ny, nz]);
    }
  }

  const subQuads = [];
  buildZygomaticArches(subQuads);
  buildNasalSeptum(subQuads);
  buildMandibleMesh(subQuads);
  buildDentalArcade(subQuads);

  const findCraniumUForY = (targetY, theta) => {
    let bestU = 0.5;
    let bestD = Infinity;
    for (let i = 0; i <= 180; i += 1) {
      const u = 0.015 + (i / 180) * 0.805;
      const p = evalCraniumSurface(u, theta);
      const d = Math.abs(p.y - targetY);
      if (d < bestD) {
        bestD = d;
        bestU = u;
      }
    }
    return bestU;
  };

  const craniumAtY = (targetY, theta, zOff = 0) => {
    const u = findCraniumUForY(targetY, theta);
    const p = evalCraniumSurface(u, theta);
    return { x: p.x, y: p.y, z: p.z + zOff };
  };

  // Subtle sculpted bony orbital margin highlight loops seated flush on raised rim
  const orbitRims = [-1, 1].map((side) => {
    const pts = [];
    const segs = 28;
    const tilt = 0.115;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const pExp = 3.25;
      const rNorm = 1.07 / Math.pow(Math.pow(Math.abs(ca), pExp) + Math.pow(Math.abs(sa), pExp), 1 / pExp);
      const lx = ca * rNorm * 0.144;
      const ry = 0.110 * (1.0 + 0.095 * clamp(lx / 0.14, -1, 1));
      const ly = sa * rNorm * ry;
      const absX = 0.252 + lx * ct + ly * st;
      const y = 0.146 - lx * st + ly * ct;
      const th = side * Math.atan2(absX, 0.56);
      const pt = craniumAtY(y, th, 0.005);
      pts.push({ x: side * absX, y, z: pt.z });
    }
    return { side, pts };
  });

  // Piriform nasal aperture bony margin + internal midline vomer septum
  const piriformRim = [];
  const pirLeft = [];
  const pirRight = [];
  for (let i = 0; i <= 14; i += 1) {
    const f = i / 14;
    const y = lerp(0.050, -0.214, f);
    const wP = evalPiriformHalfWidth(y) * 1.04;
    const thL = Math.atan2(wP, 0.62);
    const pL = craniumAtY(y, thL, 0.005);
    pirLeft.push({ x: wP, y, z: pL.z });
    pirRight.push({ x: -wP, y, z: pL.z });
  }
  const ansPt = craniumAtY(-0.218, 0, 0.008);
  for (let i = 0; i < pirLeft.length; i += 1) piriformRim.push(pirLeft[i]);
  piriformRim.push(ansPt);
  for (let i = pirRight.length - 1; i >= 0; i -= 1) piriformRim.push(pirRight[i]);
  piriformRim.push(pirLeft[0]);

  const vomerLine = [
    { x: 0, y: 0.022, z: 0.592 },
    { x: 0, y: -0.095, z: 0.600 },
    { x: 0, y: -0.205, z: 0.628 },
  ];

  // Mid-sagittal cranial & nasal bridge silhouette profile (Vertex -> Gl -> Na -> Rh)
  const sagittalVault = [];
  for (let i = 0; i <= 28; i += 1) {
    const u = 0.02 + (i / 28) * 0.59;
    const p = evalCraniumSurface(u, 0);
    if (p.y < 0.052) break;
    sagittalVault.push({ x: p.x, y: p.y, z: p.z + 0.006 });
  }

  // Hairline cranial sutures & temporal lines
  const coronalSuture = [];
  for (let i = 0; i <= 24; i += 1) {
    const s = (i / 24) * 2 - 1;
    const absS = Math.abs(s);
    const u = lerp(0.115, 0.52, absS);
    const th = s * 1.18 + Math.sin(i * 5.2) * 0.014;
    const p = evalCraniumSurface(u, th);
    coronalSuture.push({ x: p.x, y: p.y, z: p.z, n: normalize3(p.x, p.y - 0.15, p.z + 0.10) });
  }

  const sagittalSuture = [];
  for (let i = 0; i <= 14; i += 1) {
    const u = lerp(0.018, 0.24, i / 14);
    const wiggle = Math.sin(i * 6.5) * 0.018;
    const p = evalCraniumSurface(u, Math.PI + wiggle);
    sagittalSuture.push({ x: p.x, y: p.y, z: p.z, n: normalize3(p.x, p.y, p.z) });
  }

  const temporalLines = [-1, 1].map((side) => {
    const pts = [];
    for (let i = 0; i <= 14; i += 1) {
      const f = i / 14;
      const th = side * lerp(0.68, 2.05, f);
      const yT = 0.265 + Math.sin(f * Math.PI) * 0.25 - f * 0.04;
      const p = craniumAtY(yT, th, 0.004);
      pts.push({ x: p.x, y: p.y, z: p.z, n: normalize3(p.x, p.y - 0.2, p.z + 0.12) });
    }
    return { side, pts };
  });

  // Sculpted Zygomatic Arch & Mandibular Border Highlight Contours
  const zygomaRidges = [-1, 1].map((side) => ({
    side,
    pts: [
      { x: side * 0.435, y: 0.014, z: 0.468 },
      { x: side * 0.520, y: 0.014, z: 0.372 },
      { x: side * 0.584, y: 0.025, z: 0.180 },
      { x: side * 0.576, y: 0.034, z: 0.020 },
      { x: side * 0.515, y: 0.052, z: -0.148 },
    ],
  }));

  const mandibleRidges = [-1, 1].map((side) => ({
    side,
    pts: [
      { x: 0, y: -0.875, z: 0.555 },
      { x: side * 0.115, y: -0.858, z: 0.532 },
      { x: side * 0.242, y: -0.786, z: 0.422 },
      { x: side * 0.365, y: -0.680, z: 0.215 },
      { x: side * 0.452, y: -0.558, z: -0.072 }, // Gonion
      { x: side * 0.466, y: -0.338, z: -0.088 }, // Ramus
      { x: side * 0.480, y: -0.032, z: -0.092 }, // Condylion
    ],
  }));

  // 11 Canonical Osteological Cephalometric Landmarks (15 bilateral 3D nodes)
  // Each carries an anatomy-aware callout bias vector (cbx, cby) so labels ALWAYS point
  // outward into clean obsidian space (never inside eye sockets or onto horizontal planes!)
  const makeCraniumLm = (id, code, label, yTarget, theta, side, planes, priority, cbx, cby) => {
    const u = findCraniumUForY(yTarget, theta);
    const p = evalCraniumSurface(u, theta);
    const pu1 = evalCraniumSurface(Math.min(0.995, u + 0.004), theta);
    const pu0 = evalCraniumSurface(Math.max(0.005, u - 0.004), theta);
    const pt1 = evalCraniumSurface(u, theta + 0.008);
    const pt0 = evalCraniumSurface(u, theta - 0.008);
    const [nx, ny, nz] = normalize3(
      (pu1.y - pu0.y) * (pt1.z - pt0.z) - (pu1.z - pu0.z) * (pt1.y - pt0.y),
      (pu1.z - pu0.z) * (pt1.x - pt0.x) - (pu1.x - pu0.x) * (pt1.z - pt0.z),
      (pu1.x - pu0.x) * (pt1.y - pt0.y) - (pu1.y - pu0.y) * (pt1.x - pt0.x),
    );
    return {
      id,
      code,
      label,
      x: p.x + nx * 0.010,
      y: p.y + ny * 0.010,
      z: p.z + nz * 0.010,
      nx,
      ny,
      nz,
      side,
      planes,
      priority,
      cbx,
      cby,
    };
  };

  const makeDirectLm = (id, code, label, x, y, z, nx, ny, nz, side, planes, priority, cbx, cby) => {
    const n = normalize3(nx, ny, nz);
    return { id, code, label, x, y, z, nx: n[0], ny: n[1], nz: n[2], side, planes, priority, cbx, cby };
  };

  const landmarks = {
    Gl: makeCraniumLm('Gl', 'Gl', 'Glabella', 0.340, 0, 0, ['sagittal'], 5, 0.85, -0.55),
    Na: makeCraniumLm('Na', 'Na', 'Nasion', 0.235, 0, 0, ['steiner', 'vertical'], 10, 0.92, -0.40),
    Rh: makeCraniumLm('Rh', 'Rh', 'Rhinion', 0.062, 0, 0, ['sagittal'], 4, 0.98, -0.18),
    ANS: makeCraniumLm('ANS', 'ANS', 'Anterior Nasal Spine', -0.218, 0, 0, ['vertical'], 9, 0.98, 0.14),
    Pr: makeCraniumLm('Pr', 'Pr', 'Prosthion', -0.342, 0, 0, ['sagittal'], 3, 0.98, 0.22),
    Pg: makeDirectLm('Pg', 'Pg', 'Pogonion', 0, -0.772, 0.638, 0, -0.10, 0.99, 0, ['steiner'], 7, 0.96, 0.24),
    Me: makeDirectLm('Me', 'Me', 'Menton', 0, -0.878, 0.550, 0, -0.68, 0.73, 0, ['vertical', 'gonial'], 9, 0.45, 0.90),
    OrL: makeCraniumLm('OrL', 'Or', 'Orbitale', 0.024, 0.43, 1, ['frankfort'], 8, 0.72, 0.70),
    OrR: makeCraniumLm('OrR', 'Or', 'Orbitale', 0.024, -0.43, -1, ['frankfort'], 8, -0.72, 0.70),
    ZyL: makeDirectLm('ZyL', 'Zy', 'Zygion', 0.594, 0.026, 0.145, 0.96, 0.02, 0.26, 1, ['bizygomatic'], 10, 0.96, -0.28),
    ZyR: makeDirectLm('ZyR', 'Zy', 'Zygion', -0.594, 0.026, 0.145, -0.96, 0.02, 0.26, -1, ['bizygomatic'], 10, -0.96, -0.28),
    PoL: makeDirectLm('PoL', 'Po', 'Porion', 0.522, 0.022, -0.165, 0.97, 0.04, -0.22, 1, ['frankfort', 'gonial'], 9, 0.76, -0.66),
    PoR: makeDirectLm('PoR', 'Po', 'Porion', -0.522, 0.022, -0.165, -0.97, 0.04, -0.22, -1, ['frankfort', 'gonial'], 9, -0.76, -0.66),
    GoL: makeDirectLm('GoL', 'Go', 'Gonion', 0.474, -0.558, -0.072, 0.88, -0.32, -0.34, 1, ['gonial'], 10, 0.80, 0.62),
    GoR: makeDirectLm('GoR', 'Go', 'Gonion', -0.474, -0.558, -0.072, -0.88, -0.32, -0.34, -1, ['gonial'], 10, -0.80, 0.62),
  };

  CACHED_SKULL_MODEL = {
    nRows,
    nCols,
    craniumVerts,
    craniumNormals,
    subQuads,
    orbitRims,
    piriformRim,
    vomerLine,
    sagittalVault,
    coronalSuture,
    sagittalSuture,
    temporalLines,
    zygomaRidges,
    mandibleRidges,
    landmarks,
    landmarkList: Object.values(landmarks),
    canonicalLandmarkCount: 11,
  };
  return CACHED_SKULL_MODEL;
}
