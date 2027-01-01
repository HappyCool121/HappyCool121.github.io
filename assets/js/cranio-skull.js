/**
 * 3D Articulated Human Osteological Skull & Cephalometric Model (v10.2 — Carbon High Pass)
 *
 * Anatomically sculpted multi-part 3D osteology mesh built for 05 · CranioCalib:
 *   1. High-density Neurocranium & Viscerocranium (45 x 72 = 3,240 vertices, smooth
 *      central-difference normals; chamfered superellipse bony orbits p=2.58 with
 *      ~7.9 deg inferolateral cant; proportioned inverted-heart piriform nasal
 *      aperture y in [-0.192, +0.044]; true post-orbital temporal waist & medial
 *      infratemporal recess; rounded occipital/Inion/nuchal base & conical mastoid;
 *      orthognathic Na-ANS-Pr-Pg facial profile)
 *   2. Recessed Bony Nasal Septum (Vomer) inside dark piriform cavity
 *   3. Paired Sculpted 3D Zygomatic Arches flaring cleanly at Zygion (|x| ~ 0.603)
 *   4. Articulated Separate 3D Mandible (broad ~124 deg ramus meeting distal M2,
 *      leaning posterior border Gonion -> Articulare/Condylion, closed 4-quad
 *      3D coronoid fin tucked behind zygomatic arch, orthognathic mental symphysis)
 *   5. Dark Inner Oral / Palatal / Pterygoid Vault Core (seals 100% of buccal,
 *      retromolar, and inter-arch rays in deep umber inner bone shadow)
 *   6. Distinct Upper & Lower 3D Dental Arches (I1..M2) with crisp dark Curve-of-Spee
 *      occlusal shadow cleft
 *   7. 11 canonical 3D cephalometric landmarks (15 bilateral nodes) with exact 0.0 deg
 *      Frankfort Horizontal (Po.y === Or.y === +0.030) + Articulare ramus anchors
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

// Smooth C2 absolute value avoiding normal discontinuity cusps along theta = 0
function smoothAbs(x, eps = 0.018) {
  return Math.sqrt(x * x + eps * eps) - eps;
}

/**
 * Signed distance field for chamfered anatomical bony orbit (p = 2.58 rhomboid-oval,
 * ~7.9 deg natural inferolateral cant) in frontal (|x|, y) coordinates.
 */
function evalOrbitSDF(absX, y) {
  const ox0 = 0.238;
  const oy0 = 0.150;
  const tilt = 0.138;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const dx = absX - ox0;
  const dy = y - oy0;
  const lx = dx * ct - dy * st;
  const ly = dx * st + dy * ct;

  const rx = 0.136 * (1.0 + 0.04 * clamp(-ly / 0.10, -1, 1));
  const ry = 0.104 * (1.0 + 0.11 * clamp(lx / 0.13, -1, 1) - 0.04 * clamp(ly / 0.10, -1, 1));
  const p = 2.58;
  const ux = Math.abs(lx) / rx;
  const uy = Math.abs(ly) / ry;
  return Math.pow(Math.pow(ux, p) + Math.pow(uy, p), 1 / p) - 1.0;
}

/**
 * Half-width of the proportioned inverted-heart / pear-shaped piriform nasal aperture
 * constrained to y in [-0.192, +0.044] (max half-width 0.096) to preserve subnasale maxilla.
 */
function evalPiriformHalfWidth(y) {
  if (y >= 0.044 || y <= -0.192) return 0;
  const ny = clamp((0.042 - y) / 0.232, 0, 1);
  const lobe = Math.pow(Math.sin(Math.pow(ny, 0.72) * Math.PI), 0.76);
  const pear = 0.20 + 0.85 * smoothstep(0.0, 0.66, ny);
  return 0.096 * lobe * pear;
}

/**
 * Evaluate exact 3D cranium + upper facial skeleton vertex (x, y, z) plus osteological
 * cavity & ambient-occlusion metadata at parametric coordinates u in [0, 1], theta in [-pi, +pi].
 */
export function evalCraniumSurface(u, theta) {
  const absT = smoothAbs(theta, 0.025);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Full anatomical cranial base & posterior maxillary tuberosity closure:
  // anterior alveolar arch & posterior tuberosity (-0.345) -> glenoid/infratemporal roof (-0.21)
  // -> conical mastoid process (-0.307) -> rounded occipital nuchal base (-0.263)
  const yBot =
    -0.245 -
    0.100 * smoothstep(1.32, 0.82, absT) +
    0.035 * gauss(absT, 1.48, 0.18) -
    0.062 * gauss(absT, 1.96, 0.17) -
    0.018 * smoothstep(2.25, 2.95, absT);

  const uRim = 0.83;
  let y;
  let baseShrink = 1.0;
  if (u <= uRim) {
    const s = u / uRim;
    const maxAng = 1.98;
    const yArc = (1.0 - Math.cos(s * maxAng)) / (1.0 - Math.cos(maxAng));
    y = 0.96 - (0.96 - yBot) * yArc;
  } else {
    const fBase = (u - uRim) / (1.0 - uRim);
    y = lerp(yBot, -0.25, smoothstep(0, 1, fBase));
    baseShrink = Math.cos(fBase * Math.PI * 0.5);
  }

  // Smooth hemispherical neurocranial dome above brow line (y > +0.35)
  const vaultT = clamp((y - 0.35) / 0.61, 0, 1);
  const vaultRad = Math.sqrt(Math.max(0.0005, 1.0 - vaultT * vaultT));
  const envScale = vaultRad * baseShrink;

  const zCenter =
    -0.135 +
    0.125 * smoothstep(0.18, -0.26, y) * smoothstep(1.38, 0.25, absT) -
    0.025 * smoothstep(0.45, 0.92, y);

  // 1. Transverse half-breadth rx:
  //    broad parietal bosses (Euryon ~0.588) -> post-orbital temple waist (~0.536)
  //    -> medial infratemporal recess exposing TMJ & coronoid -> narrow maxilla & mastoid
  const parietalBoss = 0.056 * gauss(y, 0.47, 0.21) * gauss(absT, 1.86, 0.46);
  const frontalNarrow = -0.064 * smoothstep(0.18, 0.58, y) * smoothstep(1.25, 0.28, absT);
  const temporalWaist = -0.062 * gauss(y, 0.21, 0.15) * gauss(absT, 1.32, 0.42);
  const malarButtress = 0.074 * gauss(y, 0.022, 0.082) * gauss(absT, 0.74, 0.20);
  const mastoidCone = 0.034 * gauss(y, -0.19, 0.095) * gauss(absT, 1.96, 0.14);
  const canineFossa = -0.046 * gauss(y, -0.155, 0.082) * gauss(absT, 0.54, 0.20);
  const meatusCavity = gauss(y, 0.014, 0.032) * gauss(absT, 1.72, 0.062);

  const maxillaTaper = 1.0 - 0.43 * smoothstep(0.03, -0.22, y) * smoothstep(1.38, 0.35, absT);
  const infraTempRecess = 1.0 - 0.38 * smoothstep(0.10, -0.08, y) * gauss(absT, 1.34, 0.28);
  const cranialBaseTaper = 1.0 - 0.26 * smoothstep(0.14, -0.16, y) * smoothstep(1.42, 2.20, absT);

  const rxBase =
    (0.558 * maxillaTaper * infraTempRecess * cranialBaseTaper +
      parietalBoss +
      frontalNarrow +
      temporalWaist +
      malarButtress +
      mastoidCone +
      canineFossa -
      0.062 * meatusCavity) *
    envScale;

  // 2. Sagittal depth rz: orthognathic Na-ANS-Pr-Pg profile + full Opisthocranion/Inion/nuchal curve
  const rzFrontBase =
    0.730 -
    0.038 * smoothstep(0.38, 0.80, y) -
    0.092 * smoothstep(0.08, -0.26, y) * smoothstep(0.95, 0.0, absT) -
    0.020 * gauss(y, -0.245, 0.045) * smoothstep(0.48, 0.0, absT) -
    0.038 * gauss(y, -0.150, 0.082) * gauss(absT, 0.56, 0.22);

  const rzBackBase =
    0.775 +
    0.038 * gauss(y, 0.24, 0.23) +
    0.020 * gauss(y, 0.03, 0.065) * smoothstep(2.55, 3.10, absT) -
    0.240 * smoothstep(0.06, -0.26, y);

  const rzBase = (cosT >= 0 ? rzFrontBase : rzBackBase) * envScale;

  let x = rxBase * sinT;
  let z = zCenter + rzBase * cosT;

  let orbitCavity = 0;
  let nasalCavity = 0;
  const temporalAO = gauss(y, 0.22, 0.17) * gauss(absT, 1.24, 0.34);
  const subMalarAO = gauss(y, -0.16, 0.09) * gauss(absT, 0.62, 0.22);
  const infraTempAO = smoothstep(0.08, -0.10, y) * gauss(absT, 1.32, 0.30);
  const nuchalAO = smoothstep(0.02, -0.24, y) * smoothstep(1.85, 2.65, absT);

  // 3. Anterior osteological relief evaluated smoothly in frontal (|x|, y) coordinates
  const frontFade = smoothstep(0.06, 0.34, cosT) * smoothstep(0.86, 0.80, u);
  if (frontFade > 0.001) {
    const absX = Math.abs(x);
    const sAbsX = smoothAbs(x, 0.022);

    // 3a. Glabella & sculpted superciliary brow arches sweeping into lateral orbital pillar
    const glabella = 0.044 * gauss(y, 0.338, 0.064) * gauss(sAbsX, 0.0, 0.110);
    const browRidge =
      0.042 * gauss(y, 0.312 - 0.042 * sAbsX, 0.048) * gauss(sAbsX, 0.195, 0.165);
    const lateralPillar =
      0.036 * gauss(y, 0.160, 0.115) * gauss(sAbsX, 0.415, 0.046);

    // 3b. Concave Nasion saddle & crisp projecting nasal bones -> Rhinion overhang
    const nasionDip = -0.032 * gauss(y, 0.242, 0.038) * gauss(sAbsX, 0.0, 0.076);
    const nasalBridge =
      0.118 *
      smoothstep(0.248, 0.062, y) *
      smoothstep(0.026, 0.056, y) *
      gauss(sAbsX, 0.0, 0.048 + 0.016 * smoothstep(0.22, 0.05, y));

    // 3c. Deeply recessed chamfered anatomical bony orbits + beveled orbital rims
    const dOrb = evalOrbitSDF(absX, y);
    const orbRecess = smoothstep(0.05, -0.26, dOrb);
    const orbRimLip = 0.030 * Math.exp(-Math.pow((dOrb - 0.09) / 0.155, 2));
    orbitCavity = smoothstep(0.015, -0.19, dOrb) * frontFade;

    // 3d. Deeply recessed proportioned piriform nasal cavity + sharp Anterior Nasal Spine (ANS)
    const wPir = evalPiriformHalfWidth(y);
    let pirRecess = 0;
    let pirRimLip = 0;
    if (wPir > 0.006) {
      const pirNorm = absX / wPir;
      const ny = clamp((0.042 - y) / 0.232, 0, 1);
      const ansCut = smoothstep(0.78, 0.98, ny) * gauss(sAbsX, 0.0, 0.026);
      const inside =
        smoothstep(1.06, 0.72, pirNorm) *
        smoothstep(0.044, 0.014, y) *
        smoothstep(-0.192, -0.162, y);
      pirRecess = clamp(inside - ansCut * 0.95, 0, 1);
      pirRimLip =
        0.020 *
        Math.exp(-Math.pow((pirNorm - 1.08) / 0.20, 2)) *
        smoothstep(0.044, 0.008, y) *
        smoothstep(-0.196, -0.156, y);
      nasalCavity = pirRecess * frontFade;
    }
    const ansSpur = 0.052 * gauss(y, -0.184, 0.020) * gauss(sAbsX, 0.0, 0.024);

    // 3e. Prominent sculpted malar / zygomatic body smoothly bridging lateral orbit to zygomatic arch
    const malarBody = 0.052 * gauss(y, 0.018, 0.074) * gauss(sAbsX, 0.425, 0.102);

    // 3f. Subtle alveolar canine & incisor root eminences along upper maxilla
    const canineJugae = 0.015 * gauss(y, -0.275, 0.052) * gauss(sAbsX, 0.122, 0.034);
    const incisorJugae = 0.011 * gauss(y, -0.282, 0.050) * gauss(sAbsX, 0.040, 0.038);

    const dz =
      glabella +
      browRidge +
      lateralPillar +
      nasionDip +
      nasalBridge +
      orbRimLip -
      0.245 * orbRecess +
      pirRimLip -
      0.245 * pirRecess +
      ansSpur +
      malarBody +
      canineJugae +
      incisorJugae;

    z += dz * frontFade;
    x += (malarBody * 0.46 + lateralPillar * 0.20) * Math.sign(sinT || 1) * frontFade;
  }

  return {
    x,
    y,
    z,
    cavity: clamp(Math.max(orbitCavity, nasalCavity, meatusCavity * 0.92), 0, 1),
    orbitCavity,
    nasalCavity,
    meatusCavity,
    ao: clamp(temporalAO * 0.34 + subMalarAO * 0.32 + infraTempAO * 0.58 + nuchalAO * 0.36, 0, 0.76),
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
 * Build paired flying-buttress 3D Zygomatic Arches flaring cleanly at Zygion (outer |x| ~ 0.603)
 * beyond the constricted temples (~0.536) and tapering smoothly to the temporal root above Porion.
 */
function buildZygomaticArches(quads) {
  const spineCtrl = [
    { x: 0.410, y: 0.015, z: 0.448, hh: 0.074, ht: 0.040 }, // broad anterior malar fusion
    { x: 0.506, y: 0.015, z: 0.358, hh: 0.060, ht: 0.032 }, // solid malar shoulder
    { x: 0.562, y: 0.020, z: 0.245, hh: 0.048, ht: 0.026 }, // approaching Zygion
    { x: 0.582, y: 0.026, z: 0.130, hh: 0.038, ht: 0.022 }, // Zygion lateral apex (outer |x| ~ 0.604)
    { x: 0.562, y: 0.034, z: 0.010, hh: 0.033, ht: 0.019 }, // mid arch bridge over infratemporal gap
    { x: 0.526, y: 0.042, z: -0.092, hh: 0.034, ht: 0.020 }, // posterior root
    { x: 0.478, y: 0.050, z: -0.175, hh: 0.038, ht: 0.022 }, // temporal fusion above Porion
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
  const yStops = [0.022, -0.045, -0.115, -0.180];
  const zFront = [0.555, 0.562, 0.575, 0.590];
  const zBack = [0.435, 0.430, 0.430, 0.445];
  const halfW = 0.007;

  for (let i = 0; i < yStops.length - 1; i += 1) {
    const y0 = yStops[i];
    const y1 = yStops[i + 1];
    pushOrientedQuad(
      quads,
      { x: -halfW, y: y0, z: zFront[i] },
      { x: halfW, y: y0, z: zFront[i] },
      { x: halfW, y: y1, z: zFront[i + 1] },
      { x: -halfW, y: y1, z: zFront[i + 1] },
      { x: 0, y: (y0 + y1) * 0.5, z: 0.43 },
      { part: 'septum', cavity: 0.20, ao: 0.34, r: i, c: 0 },
    );
    for (const side of [-1, 1]) {
      pushOrientedQuad(
        quads,
        { x: side * halfW, y: y0, z: zFront[i] },
        { x: side * halfW, y: y0, z: zBack[i] },
        { x: side * halfW, y: y1, z: zBack[i + 1] },
        { x: side * halfW, y: y1, z: zFront[i + 1] },
        { x: 0, y: (y0 + y1) * 0.5, z: 0.50 },
        { part: 'septum', cavity: 0.28, ao: 0.42, r: i, c: side > 0 ? 1 : 2 },
      );
    }
  }
}

/**
 * Build Articulated Separate 3D Mandible:
 *  - Broad ramus (tz = +0.250..+0.268 meeting distal M2, closing cheek gap completely)
 *  - Canonical ~124 deg Gonial angle leaning posteriorly from Gonion (z=-0.058) to Condylion (z=-0.148)
 *  - Closed 4-quad 3D coronoid process tucking cleanly beneath the zygomatic arch
 *  - Orthognathic mental protuberance (Pogonion z ~ +0.618)
 */
function buildMandibleMesh(quads) {
  const halfStations = [
    { bx: 0.000, by: -0.860, bz: 0.540, tx: 0.000, ty: -0.508, tz: 0.598, thick: 0.056, chin: 1.00 },
    { bx: 0.092, by: -0.848, bz: 0.526, tx: 0.086, ty: -0.510, tz: 0.582, thick: 0.054, chin: 0.72 },
    { bx: 0.180, by: -0.808, bz: 0.472, tx: 0.164, ty: -0.512, tz: 0.524, thick: 0.052, chin: 0.24 },
    { bx: 0.268, by: -0.752, bz: 0.376, tx: 0.236, ty: -0.506, tz: 0.432, thick: 0.050, chin: 0.0 },
    { bx: 0.342, by: -0.692, bz: 0.245, tx: 0.304, ty: -0.482, tz: 0.335, thick: 0.050, chin: 0.0 },
    { bx: 0.396, by: -0.626, bz: 0.098, tx: 0.362, ty: -0.435, tz: 0.285, thick: 0.048, chin: 0.0 },
    { bx: 0.432, by: -0.556, bz: -0.058, tx: 0.398, ty: -0.355, tz: 0.268, thick: 0.044, chin: 0.0 }, // k=6: Gonion (~124 deg) + oblique line meeting M2
    { bx: 0.444, by: -0.440, bz: -0.084, tx: 0.412, ty: -0.268, tz: 0.258, thick: 0.038, chin: 0.0 }, // k=7: broad lower ramus
    { bx: 0.454, by: -0.315, bz: -0.106, tx: 0.424, ty: -0.185, tz: 0.250, thick: 0.036, chin: 0.0 }, // k=8: broad mid ramus (dz = 0.356!)
    { bx: 0.462, by: -0.195, bz: -0.122, tx: 0.438, ty: -0.112, tz: 0.085, thick: 0.034, chin: 0.0 }, // k=9: sigmoid notch floor
    { bx: 0.468, by: -0.098, bz: -0.136, tx: 0.452, ty: -0.078, tz: -0.032, thick: 0.034, chin: 0.0 }, // k=10: condylar neck
    { bx: 0.474, by: -0.025, bz: -0.148, tx: 0.462, ty: -0.012, tz: -0.074, thick: 0.042, chin: 0.0 }, // k=11: condylar head (Articulare posterior border)
    { bx: 0.474, by: 0.014, bz: -0.140, tx: 0.468, ty: 0.020, tz: -0.092, thick: 0.036, chin: 0.0 },  // k=12: Condylion TMJ cap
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

    const pogPush = st.chin * 0.036;
    const sulcusCut = st.chin * -0.020;

    const ring = [
      pAt(0.00, th * 0.10),
      pAt(0.14, th * 0.62 + pogPush * 0.65),
      pAt(0.32, th * 0.78 + pogPush),
      pAt(0.68, th * 0.56 + sulcusCut),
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
        cavity: isLingual ? 0.32 : 0,
        ao: isLingual ? 0.42 : 0.04,
        r: i,
        c: j,
      });
    }
  }

  for (const idx of [0, rings.length - 1]) {
    const r = rings[idx];
    const ctr = centers[idx];
    const topCap = { x: ctr.x, y: ctr.y + 0.020, z: ctr.z };
    for (let j = 0; j < ringLen; j += 1) {
      const jn = (j + 1) % ringLen;
      pushOrientedQuad(quads, r[j], r[jn], topCap, topCap, { x: ctr.x, y: ctr.y - 0.05, z: ctr.z }, {
        part: 'mandible',
        cavity: 0,
        ao: 0.12,
        r: idx,
        c: j,
      });
    }
  }

  // Closed 4-quad 3D Coronoid Process fin tucking cleanly beneath the Zygomatic Arch
  for (const side of [-1, 1]) {
    const b0 = { x: side * 0.424, y: -0.215, z: 0.255 };
    const b1 = { x: side * 0.432, y: -0.155, z: 0.165 };
    const n0 = { x: side * 0.438, y: -0.108, z: 0.082 };
    const ap = { x: side * 0.430, y: 0.030, z: 0.218 };
    const out = side * 0.017;

    const ob0 = { x: b0.x + out, y: b0.y, z: b0.z };
    const ob1 = { x: b1.x + out, y: b1.y, z: b1.z };
    const on0 = { x: n0.x + out, y: n0.y, z: n0.z };
    const oap = { x: ap.x + out, y: ap.y, z: ap.z };

    const ib0 = { x: b0.x - out, y: b0.y, z: b0.z };
    const ib1 = { x: b1.x - out, y: b1.y, z: b1.z };
    const in0 = { x: n0.x - out, y: n0.y, z: n0.z };
    const iap = { x: ap.x - out, y: ap.y, z: ap.z };

    const center = { x: side * 0.430, y: -0.112, z: 0.180 };

    // 1. Outer buccal face
    pushOrientedQuad(quads, ob0, ob1, on0, oap, { x: center.x - side * 0.08, y: center.y, z: center.z }, {
      part: 'mandible',
      cavity: 0,
      ao: 0.24,
      r: 98,
      c: side > 0 ? 1 : 0,
    });
    // 2. Inner lingual face
    pushOrientedQuad(quads, ib0, iap, in0, ib1, { x: center.x + side * 0.08, y: center.y, z: center.z }, {
      part: 'mandible',
      cavity: 0.26,
      ao: 0.42,
      r: 99,
      c: side > 0 ? 1 : 0,
    });
    // 3. Anterior beveled border edge (b0 -> apex)
    pushOrientedQuad(quads, ob0, oap, iap, ib0, { x: center.x, y: center.y, z: center.z - 0.10 }, {
      part: 'mandible',
      cavity: 0,
      ao: 0.32,
      r: 100,
      c: side > 0 ? 1 : 0,
    });
    // 4. Posterior sigmoid-notch border edge (apex -> notch)
    pushOrientedQuad(quads, oap, on0, in0, iap, { x: center.x, y: center.y - 0.08, z: center.z + 0.06 }, {
      part: 'mandible',
      cavity: 0.12,
      ao: 0.28,
      r: 101,
      c: side > 0 ? 1 : 0,
    });
  }
}

/**
 * Build dark inner Oral / Palatal / Pterygoid Vault Core (part: 'oralCore')
 * sealing 100% of buccal-corridor, retromolar, and inter-arch occlusal rays in
 * deep umber inner bone shadow (never pierced by #06070A background).
 */
function buildOralVaultCore(quads) {
  const segs = 14;
  const vStrips = 4;
  const yTop = -0.185;
  const yBot = -0.525;
  const rxTop = 0.285;
  const rzTop = 0.345;
  const rxBot = 0.265;
  const rzBot = 0.325;
  const zCtr = 0.225;
  const aMax = 1.52;

  // 1. 14-segment dark inner horseshoe vault behind teeth & alveolar arches
  for (let vs = 0; vs < vStrips; vs += 1) {
    const f0 = vs / vStrips;
    const f1 = (vs + 1) / vStrips;
    const y0 = lerp(yTop, yBot, f0);
    const y1 = lerp(yTop, yBot, f1);
    const rx0 = lerp(rxTop, rxBot, f0);
    const rz0 = lerp(rzTop, rzBot, f0);
    const rx1 = lerp(rxTop, rxBot, f1);
    const rz1 = lerp(rzTop, rzBot, f1);

    for (let i = 0; i < segs; i += 1) {
      const a0 = lerp(-aMax, aMax, i / segs);
      const a1 = lerp(-aMax, aMax, (i + 1) / segs);
      const p0 = { x: rx0 * Math.sin(a0), y: y0, z: zCtr + rz0 * Math.cos(a0) };
      const p1 = { x: rx0 * Math.sin(a1), y: y0, z: zCtr + rz0 * Math.cos(a1) };
      const p2 = { x: rx1 * Math.sin(a1), y: y1, z: zCtr + rz1 * Math.cos(a1) };
      const p3 = { x: rx1 * Math.sin(a0), y: y1, z: zCtr + rz1 * Math.cos(a0) };
      pushOrientedQuad(quads, p0, p1, p2, p3, { x: 0, y: (y0 + y1) * 0.5, z: zCtr - 0.12 }, {
        part: 'oralCore',
        cavity: 0.24,
        ao: 0.76,
        r: vs,
        c: i,
      });
    }
  }

  // 2. Bilateral sub-zygomatic / pterygoid medial backplate sealing retromolar & cheek rays
  //    Tapered smoothly inside the ramus & mandibular body silhouette so it never pokes out.
  const bpRows = [
    { y: 0.020, hx: 0.370, z: 0.160 },
    { y: -0.140, hx: 0.398, z: 0.162 },
    { y: -0.320, hx: 0.386, z: 0.145 },
    { y: -0.435, hx: 0.352, z: 0.124 },
    { y: -0.525, hx: 0.322, z: 0.100 },
  ];
  const xSegs = 4;
  for (let ri = 0; ri < bpRows.length - 1; ri += 1) {
    const r0 = bpRows[ri];
    const r1 = bpRows[ri + 1];
    for (let xi = 0; xi < xSegs; xi += 1) {
      const fx0 = (xi / xSegs) * 2 - 1;
      const fx1 = ((xi + 1) / xSegs) * 2 - 1;
      const p0 = { x: fx0 * r0.hx, y: r0.y, z: r0.z };
      const p1 = { x: fx1 * r0.hx, y: r0.y, z: r0.z };
      const p2 = { x: fx1 * r1.hx, y: r1.y, z: r1.z };
      const p3 = { x: fx0 * r1.hx, y: r1.y, z: r1.z };
      pushOrientedQuad(quads, p0, p1, p2, p3, { x: 0, y: (r0.y + r1.y) * 0.5, z: -0.10 }, {
        part: 'oralCore',
        cavity: 0.24,
        ao: 0.76,
        r: 20 + ri,
        c: xi,
      });
    }
  }
}

/**
 * Build distinct, anatomically proportioned 3D Upper & Lower Dental Arches (I1..M2)
 * flush beneath Prosthion (z = 0.636), overlapping anterior ramus at distal M2 (z = 0.292),
 * and separated by a crisp ~0.020 dark Curve-of-Spee occlusal shadow cleft.
 */
function buildDentalArcade(quads) {
  const upperSpecs = [
    { a0: 0.012, a1: 0.164, hCrown: 0.078, zBulge: 0.010 }, // I1
    { a0: 0.178, a1: 0.308, hCrown: 0.072, zBulge: 0.007 }, // I2
    { a0: 0.324, a1: 0.474, hCrown: 0.080, zBulge: 0.012 }, // C
    { a0: 0.492, a1: 0.654, hCrown: 0.070, zBulge: 0.007 }, // P1
    { a0: 0.672, a1: 0.848, hCrown: 0.066, zBulge: 0.006 }, // P2
    { a0: 0.868, a1: 1.115, hCrown: 0.063, zBulge: 0.005 }, // M1
    { a0: 1.135, a1: 1.385, hCrown: 0.060, zBulge: 0.004 }, // M2 (meets anterior mandibular ramus!)
  ];
  const lowerSpecs = [
    { a0: 0.010, a1: 0.128, hCrown: 0.070, zBulge: 0.007 }, // i1
    { a0: 0.142, a1: 0.268, hCrown: 0.070, zBulge: 0.007 }, // i2
    { a0: 0.284, a1: 0.432, hCrown: 0.074, zBulge: 0.010 }, // c
    { a0: 0.450, a1: 0.618, hCrown: 0.066, zBulge: 0.007 }, // p1
    { a0: 0.636, a1: 0.822, hCrown: 0.063, zBulge: 0.006 }, // p2
    { a0: 0.842, a1: 1.095, hCrown: 0.060, zBulge: 0.005 }, // m1
    { a0: 1.115, a1: 1.365, hCrown: 0.058, zBulge: 0.004 }, // m2
  ];

  const archPoint = (ang, rx, rz, zCtr, y) => ({
    x: rx * Math.sin(ang),
    y,
    z: zCtr + rz * Math.cos(ang),
  });

  const addArch = (specs, isUpper) => {
    const rx = isUpper ? 0.308 : 0.290;
    const rz = isUpper ? 0.418 : 0.396;
    const zCtr = 0.218;
    const baseDepth = 0.050;

    for (const side of [-1, 1]) {
      for (let ti = 0; ti < specs.length; ti += 1) {
        const sp = specs[ti];
        const angA = side * sp.a0;
        const angB = side * sp.a1;
        const angMid = (angA + angB) * 0.5;
        const absAng = Math.abs(angMid);

        const spee = 0.034 * smoothstep(0.32, 1.30, absAng);
        // Distinct ~0.020 dark occlusal shadow cleft along the entire Curve of Spee!
        const yGum = isUpper ? -0.340 + spee * 0.74 : -0.510 + spee * 1.48;
        const yOcc = isUpper ? yGum - sp.hCrown : yGum + sp.hCrown;

        const rOut = 1.0 + sp.zBulge;
        const rIn = 1.0 - baseDepth / rx;

        const g0 = archPoint(angA, rx * rOut, rz * rOut, zCtr, yGum);
        const g1 = archPoint(angB, rx * rOut, rz * rOut, zCtr, yGum);
        const o0 = archPoint(angA, rx * (rOut - 0.015), rz * (rOut - 0.015), zCtr, yOcc);
        const o1 = archPoint(angB, rx * (rOut - 0.015), rz * (rOut - 0.015), zCtr, yOcc);

        const ig0 = archPoint(angA, rx * rIn, rz * rIn, zCtr, yGum);
        const ig1 = archPoint(angB, rx * rIn, rz * rIn, zCtr, yGum);
        const io0 = archPoint(angA, rx * rIn, rz * rIn, zCtr, yOcc);
        const io1 = archPoint(angB, rx * rIn, rz * rIn, zCtr, yOcc);

        const refInner = { x: 0, y: (yGum + yOcc) * 0.5, z: zCtr + 0.04 };
        const buccalAO = 0.05 + smoothstep(0.55, 1.34, absAng) * 0.36;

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
            ao: buccalAO + 0.18,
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
            ao: buccalAO + 0.22,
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

  // High-density 45 x 72 = 3,240 vertex cranium mesh for razor-sharp micro-ASCII sampling
  const uList = [];
  for (let i = 0; i <= 12; i += 1) {
    uList.push(0.010 + (i / 12) * 0.310); // 13 vault rows: 0.010 .. 0.320
  }
  for (let i = 1; i <= 26; i += 1) {
    uList.push(0.320 + (i / 26) * 0.510); // 26 facial rows: 0.320 .. 0.830 (matches uRim = 0.83)
  }
  for (let i = 1; i <= 6; i += 1) {
    uList.push(0.830 + (i / 6) * 0.162); // 6 cranial base rows: 0.830 .. 0.992
  }

  const halfTheta = [];
  for (let i = 0; i <= 20; i += 1) {
    halfTheta.push((i / 20) * 0.90); // 21 values: fine anterior facial zone
  }
  for (let i = 1; i <= 10; i += 1) {
    halfTheta.push(0.90 + (i / 10) * 1.12); // 10 values: temple, infratemporal, Porion, mastoid
  }
  for (let i = 1; i <= 6; i += 1) {
    halfTheta.push(2.02 + (i / 6) * (Math.PI - 2.02)); // 6 values: occipital vault & Inion
  }

  const thetaList = [];
  for (let i = halfTheta.length - 1; i >= 1; i -= 1) {
    thetaList.push(-halfTheta[i]);
  }
  thetaList.push(0);
  for (let i = 1; i < halfTheta.length - 1; i += 1) {
    thetaList.push(halfTheta[i]);
  }

  const nRows = uList.length; // 45
  const nCols = thetaList.length; // 72
  const craniumVerts = [];
  const craniumNormals = [];
  const du = 0.004;
  const dt = 0.008;

  for (let r = 0; r < nRows; r += 1) {
    const u = uList[r];
    for (let c = 0; c < nCols; c += 1) {
      const th = thetaList[c];
      const p = evalCraniumSurface(u, th);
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
  buildOralVaultCore(subQuads);
  buildZygomaticArches(subQuads);
  buildNasalSeptum(subQuads);
  buildMandibleMesh(subQuads);
  buildDentalArcade(subQuads);

  const findCraniumUForY = (targetY, theta) => {
    let bestU = 0.5;
    let bestD = Infinity;
    for (let i = 0; i <= 180; i += 1) {
      const u = 0.015 + (i / 180) * 0.815;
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

  // Chamfered anatomical bony orbital rim highlight loops matching evalOrbitSDF (p = 2.58)
  const orbitRims = [-1, 1].map((side) => {
    const pts = [];
    const segs = 32;
    const tilt = 0.138;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const pExp = 2.58;
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const rNorm = 1.07 / Math.pow(Math.pow(Math.abs(ca), pExp) + Math.pow(Math.abs(sa), pExp), 1 / pExp);
      const lx0 = ca * rNorm * 0.136;
      const ly0 = sa * rNorm * 0.104;
      const rx = 0.136 * (1.0 + 0.04 * clamp(-ly0 / 0.10, -1, 1));
      const ry = 0.104 * (1.0 + 0.11 * clamp(lx0 / 0.13, -1, 1) - 0.04 * clamp(ly0 / 0.10, -1, 1));
      const lx = ca * rNorm * rx;
      const ly = sa * rNorm * ry;
      const absX = 0.238 + lx * ct + ly * st;
      const y = 0.150 - lx * st + ly * ct;
      const th = side * Math.atan2(absX, 0.56);
      const pt = craniumAtY(y, th, 0.005);
      pts.push({ x: side * absX, y, z: pt.z });
    }
    return { side, pts };
  });

  // Proportioned piriform nasal aperture bony margin + internal midline vomer septum
  const piriformRim = [];
  const pirLeft = [];
  const pirRight = [];
  for (let i = 0; i <= 14; i += 1) {
    const f = i / 14;
    const y = lerp(0.040, -0.184, f);
    const wP = evalPiriformHalfWidth(y) * 1.04;
    const thL = Math.atan2(wP, 0.60);
    const pL = craniumAtY(y, thL, 0.005);
    pirLeft.push({ x: wP, y, z: pL.z });
    pirRight.push({ x: -wP, y, z: pL.z });
  }
  const ansPt = craniumAtY(-0.184, 0, 0.006);
  for (let i = 0; i < pirLeft.length; i += 1) piriformRim.push(pirLeft[i]);
  piriformRim.push(ansPt);
  for (let i = pirRight.length - 1; i >= 0; i -= 1) piriformRim.push(pirRight[i]);
  piriformRim.push(pirLeft[0]);

  const vomerLine = [
    { x: 0, y: 0.020, z: 0.560 },
    { x: 0, y: -0.080, z: 0.570 },
    { x: 0, y: -0.178, z: 0.594 },
  ];

  // Mid-sagittal cranial & nasal bridge silhouette profile (Vertex -> Gl -> Na -> Rh)
  const sagittalVault = [];
  for (let i = 0; i <= 28; i += 1) {
    const u = 0.02 + (i / 28) * 0.59;
    const p = evalCraniumSurface(u, 0);
    if (p.y < 0.046) break;
    sagittalVault.push({ x: p.x, y: p.y, z: p.z + 0.005 });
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

  // Sculpted Zygomatic Arch & Mandibular Border Highlight Contours (Z-tested in renderer)
  const zygomaRidges = [-1, 1].map((side) => ({
    side,
    pts: [
      { x: side * 0.432, y: 0.015, z: 0.460 },
      { x: side * 0.522, y: 0.016, z: 0.362 },
      { x: side * 0.596, y: 0.026, z: 0.165 },
      { x: side * 0.578, y: 0.034, z: 0.012 },
      { x: side * 0.500, y: 0.050, z: -0.155 },
    ],
  }));

  const mandibleRidges = [-1, 1].map((side) => ({
    side,
    pts: [
      { x: 0, y: -0.860, z: 0.548 },
      { x: side * 0.180, y: -0.808, z: 0.476 },
      { x: side * 0.342, y: -0.692, z: 0.248 },
      { x: side * 0.438, y: -0.556, z: -0.058 }, // Gonion
      { x: side * 0.462, y: -0.315, z: -0.106 }, // Posterior ramus
      { x: side * 0.478, y: -0.020, z: -0.148 }, // Articulare / Condylion
    ],
  }));

  // 11 Canonical Osteological Cephalometric Landmarks (15 bilateral 3D nodes)
  // Or & Po share exact y = +0.030 for a true 0.0 deg Frankfort Horizontal plane.
  const makeCraniumLm = (id, code, label, yTarget, theta, side, planes, priority, cbx, cby, forceY = null) => {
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
      x: p.x + nx * 0.008,
      y: forceY !== null ? forceY : p.y + ny * 0.008,
      z: p.z + nz * 0.008,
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
    Gl: makeCraniumLm('Gl', 'Gl', 'Glabella', 0.340, 0, 0, ['sagittal'], 5, 0.90, -0.44),
    Na: makeCraniumLm('Na', 'Na', 'Nasion', 0.242, 0, 0, ['steiner', 'vertical'], 10, 0.94, -0.34),
    Rh: makeCraniumLm('Rh', 'Rh', 'Rhinion', 0.054, 0, 0, ['sagittal'], 4, 0.98, -0.14),
    ANS: makeCraniumLm('ANS', 'ANS', 'Anterior Nasal Spine', -0.184, 0, 0, ['vertical'], 9, 0.98, 0.06),
    Pr: makeCraniumLm('Pr', 'Pr', 'Prosthion', -0.336, 0, 0, ['sagittal'], 3, 0.98, 0.16),
    Pg: makeDirectLm('Pg', 'Pg', 'Pogonion', 0, -0.762, 0.618, 0, -0.08, 0.99, 0, ['steiner'], 7, 0.96, 0.18),
    Me: makeDirectLm('Me', 'Me', 'Menton', 0, -0.862, 0.542, 0, -0.68, 0.73, 0, ['vertical', 'gonial'], 9, 0.62, 0.78),
    OrL: makeCraniumLm('OrL', 'Or', 'Orbitale', 0.030, 0.41, 1, ['frankfort'], 8, 0.78, 0.62, 0.030),
    OrR: makeCraniumLm('OrR', 'Or', 'Orbitale', 0.030, -0.41, -1, ['frankfort'], 8, -0.78, 0.62, 0.030),
    ZyL: makeDirectLm('ZyL', 'Zy', 'Zygion', 0.602, 0.026, 0.132, 0.96, 0.02, 0.26, 1, ['bizygomatic'], 10, 0.96, -0.26),
    ZyR: makeDirectLm('ZyR', 'Zy', 'Zygion', -0.602, 0.026, 0.132, -0.96, 0.02, 0.26, -1, ['bizygomatic'], 10, -0.96, -0.26),
    PoL: makeDirectLm('PoL', 'Po', 'Porion', 0.486, 0.030, -0.168, 0.97, 0.04, -0.22, 1, ['frankfort'], 9, 0.78, -0.62),
    PoR: makeDirectLm('PoR', 'Po', 'Porion', -0.486, 0.030, -0.168, -0.97, 0.04, -0.22, -1, ['frankfort'], 9, -0.78, -0.62),
    GoL: makeDirectLm('GoL', 'Go', 'Gonion', 0.454, -0.556, -0.058, 0.88, -0.32, -0.34, 1, ['gonial'], 10, 0.82, 0.56),
    GoR: makeDirectLm('GoR', 'Go', 'Gonion', -0.454, -0.556, -0.058, -0.88, -0.32, -0.34, -1, ['gonial'], 10, -0.82, 0.56),
  };

  // Articulare posterior condylar tangent anchors for true ~124 deg Ar -> Go -> Me Gonial chord
  const gonialRamusAnchors = {
    L: { x: 0.476, y: -0.018, z: -0.146 },
    R: { x: -0.476, y: -0.018, z: -0.146 },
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
    gonialRamusAnchors,
  };
  return CACHED_SKULL_MODEL;
}
