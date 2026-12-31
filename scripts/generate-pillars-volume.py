#!/usr/bin/env python3
"""
Deterministic Offline 3D Volumetric Pillars of Creation Generator (v7 — High-Fidelity Polish)

Sculpts a high-detail 128x128x128 volumetric nebula faithful to Denys Bondartsov's
(@ZimOby) procedural Pillars of Creation cube and Hubble M16 Eagle Nebula imagery,
packing all 128 Z-slices into a 2048x2048 (16x8 per half) opaque lossless 24-bit RGB
PNG slice atlas (assets/img/pillars-volume.png, IHDR color_type=2, zero alpha channel,
<= 2.2 MB) for real-time 60 FPS WebGL2 TEXTURE_3D volumetric raymarching.

Key astrophysical upgrades:
  - Expansive 3D Hubble O III sapphire-teal-cyan cavity nebula filling ~80% of the
    [-0.5, +0.5]^3 specimen cube right up to the upper, upper-left, right, and lower-right
    cube walls (only a ~1.8-voxel clean edge taper, zero wide empty black moat), while
    keeping only the lower-left void dark obsidian space and keeping the narrow foreground
    corridor directly in front of the pillars clear so cyan never grays out warm dust.
  - Asymmetric, serrated, craggy rocky Pillars of Creation with anisotropic photo-evaporative
    wind striations, dark crevices, eroded ledges, and evaporating fingerlets (EGGs) —
    never smooth rounded spheres on cylindrical sticks.
  - Strictly top-rear OB starlight UV radiative transfer (sigma_uv ~ 19, zero ambient floor)
    so the front interiors of all 3 pillar heads & trunks stay richly textured dark
    espresso-mahogany while ONLY the thin outer 2-4px photo-evaporative silhouette skin
    blazes in ember-orange, solar gold, and warm ivory-white.

Channels (opaque 24-bit RGB PNG, IHDR color_type = 2 — ZERO alpha channel so Safari /
WebKit CoreGraphics can never premultiply or zero out channels where warm_ch == 0):
  - Top half    (y =    0..1023): R = dust, G = uv_rim, B = gas_emission (O III cyan-teal gas)
  - Bottom half (y = 1024..2047): R = warm_ch (rust/copper subsurface scatter), G = 0, B = 0
"""

from __future__ import annotations

import math
import os
import struct
import time
import zlib
import numpy as np

GRID_N = 128
TILES_X = 16
TILES_Y = 8
OUT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "assets",
    "img",
    "pillars-volume.png",
)

# Shared resting isometric camera basis (yaw = 45 deg, tilt = 32.4 deg)
REST_YAW = math.radians(45.0)
REST_TILT = math.radians(32.4)


def build_rest_basis():
    cy, sy = math.cos(REST_YAW), math.sin(REST_YAW)
    ct, st = math.cos(REST_TILT), math.sin(REST_TILT)
    fwd_to_cam = np.array([ct * sy, st, ct * cy], dtype=np.float32)
    right = np.array([cy, 0.0, -sy], dtype=np.float32)
    up = np.cross(fwd_to_cam, right).astype(np.float32)
    up /= np.linalg.norm(up)
    return right, up, fwd_to_cam


RIGHT_BASIS, UP_BASIS, FRONT_BASIS = build_rest_basis()


def ruf_to_xyz(r: float, u: float, f: float) -> np.ndarray:
    """Convert resting-view (screen-right, screen-up, front-toward-viewer) to object XYZ."""
    return (r * RIGHT_BASIS + u * UP_BASIS + f * FRONT_BASIS).astype(np.float32)


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smin(a: np.ndarray, b: np.ndarray, k: float) -> np.ndarray:
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def periodic_value_noise_3d(n: int, freq: int, rng: np.random.Generator) -> np.ndarray:
    assert n % freq == 0, f"n={n} must be divisible by freq={freq}"
    stride = n // freq
    lattice = rng.random((freq, freq, freq), dtype=np.float32)

    idx = np.arange(n, dtype=np.int32)
    i0 = (idx // stride) % freq
    i1 = (i0 + 1) % freq
    t = (idx % stride).astype(np.float32) / float(stride)
    w = t * t * (3.0 - 2.0 * t)

    a = lattice[:, :, i0] * (1.0 - w[None, None, :]) + lattice[:, :, i1] * w[None, None, :]
    b = a[:, i0, :] * (1.0 - w[None, :, None]) + a[:, i1, :] * w[None, :, None]
    c = b[i0, :, :] * (1.0 - w[:, None, None]) + b[i1, :, :] * w[:, None, None]
    return c.astype(np.float32, copy=False)


def build_fbm_3d(n: int, freqs: tuple[int, ...], weights: tuple[float, ...], seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((n, n, n), dtype=np.float32)
    w_sum = 0.0
    for f, w in zip(freqs, weights):
        acc += w * periodic_value_noise_3d(n, f, rng)
        w_sum += w
    return acc / w_sum


def build_ridged_3d(n: int, freqs: tuple[int, ...], weights: tuple[float, ...], seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((n, n, n), dtype=np.float32)
    w_sum = 0.0
    for f, w in zip(freqs, weights):
        v = periodic_value_noise_3d(n, f, rng)
        r = 1.0 - np.abs(2.0 * v - 1.0)
        acc += w * (r * r)
        w_sum += w
    return acc / w_sum


def build_worley_billow_3d(n: int, cells: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    pts = rng.random((cells, cells, cells, 3), dtype=np.float32)

    coords = (np.arange(n, dtype=np.float32) + 0.5) * (cells / float(n))
    cell_idx = np.floor(coords).astype(np.int32)
    frac = coords - cell_idx

    gx, gy, gz = np.meshgrid(frac, frac, frac, indexing="ij")
    ix, iy, iz = np.meshgrid(cell_idx, cell_idx, cell_idx, indexing="ij")

    min_d2 = np.full((n, n, n), 10.0, dtype=np.float32)
    for ox in (-1, 0, 1):
        nx = (ix + ox) % cells
        for oy in (-1, 0, 1):
            ny = (iy + oy) % cells
            for oz in (-1, 0, 1):
                nz = (iz + oz) % cells
                fp = pts[nx, ny, nz]
                dx = (ox + fp[..., 0]) - gx
                dy = (oy + fp[..., 1]) - gy
                dz = (oz + fp[..., 2]) - gz
                d2 = dx * dx + dy * dy + dz * dz
                np.minimum(min_d2, d2, out=min_d2)

    dist = np.sqrt(np.clip(min_d2, 0.0, 3.0))
    return np.clip(1.0 - dist * 0.92, 0.0, 1.0).astype(np.float32)


def sample_trilinear_clamp(vol: np.ndarray, ux: np.ndarray, uy: np.ndarray, uz: np.ndarray) -> np.ndarray:
    n = vol.shape[0]
    fx = np.clip(ux * n - 0.5, 0.0, n - 1.0001)
    fy = np.clip(uy * n - 0.5, 0.0, n - 1.0001)
    fz = np.clip(uz * n - 0.5, 0.0, n - 1.0001)

    x0 = fx.astype(np.int32)
    y0 = fy.astype(np.int32)
    z0 = fz.astype(np.int32)
    x1 = np.minimum(x0 + 1, n - 1)
    y1 = np.minimum(y0 + 1, n - 1)
    z1 = np.minimum(z0 + 1, n - 1)

    tx = fx - x0
    ty = fy - y0
    tz = fz - z0
    itx = 1.0 - tx
    ity = 1.0 - ty
    itz = 1.0 - tz

    c00 = vol[x0, y0, z0] * itx + vol[x1, y0, z0] * tx
    c10 = vol[x0, y1, z0] * itx + vol[x1, y1, z0] * tx
    c01 = vol[x0, y0, z1] * itx + vol[x1, y0, z1] * tx
    c11 = vol[x0, y1, z1] * itx + vol[x1, y1, z1] * tx

    return (c00 * ity + c10 * ty) * itz + (c01 * ity + c11 * ty) * tz


def sample_trilinear_wrap(vol: np.ndarray, ux: np.ndarray, uy: np.ndarray, uz: np.ndarray) -> np.ndarray:
    n = vol.shape[0]
    fx = (ux * n) % n
    fy = (uy * n) % n
    fz = (uz * n) % n

    x0 = fx.astype(np.int32) % n
    y0 = fy.astype(np.int32) % n
    z0 = fz.astype(np.int32) % n
    x1 = (x0 + 1) % n
    y1 = (y0 + 1) % n
    z1 = (z0 + 1) % n

    tx = fx - np.floor(fx)
    ty = fy - np.floor(fy)
    tz = fz - np.floor(fz)
    itx = 1.0 - tx
    ity = 1.0 - ty
    itz = 1.0 - tz

    c00 = vol[x0, y0, z0] * itx + vol[x1, y0, z0] * tx
    c10 = vol[x0, y1, z0] * itx + vol[x1, y1, z0] * tx
    c01 = vol[x0, y0, z1] * itx + vol[x1, y0, z1] * tx
    c11 = vol[x0, y1, z1] * itx + vol[x1, y1, z1] * tx

    return (c00 * ity + c10 * ty) * itz + (c01 * ity + c11 * ty) * tz


def tapered_capsule_sdf(
    px: np.ndarray,
    py: np.ndarray,
    pz: np.ndarray,
    a: np.ndarray,
    b: np.ndarray,
    ra: float,
    rb: float,
) -> np.ndarray:
    pax = px - a[0]
    pay = py - a[1]
    paz = pz - a[2]
    ba = b - a
    baba = float(np.dot(ba, ba))
    t = np.clip((pax * ba[0] + pay * ba[1] + paz * ba[2]) / max(baba, 1e-8), 0.0, 1.0)
    dx = pax - ba[0] * t
    dy = pay - ba[1] * t
    dz = paz - ba[2] * t
    dist = np.sqrt(dx * dx + dy * dy + dz * dz)
    radius = ra + (rb - ra) * t
    return dist - radius


def ellipsoid_sdf(
    px: np.ndarray,
    py: np.ndarray,
    pz: np.ndarray,
    center: np.ndarray,
    rx: float,
    ry: float,
    rz: float,
) -> np.ndarray:
    """Asymmetric rocky lobe SDF in resting (R, U, F) basis to avoid spherical Q-tip caps."""
    vx = px - center[0]
    vy = py - center[1]
    vz = pz - center[2]
    lr = (vx * RIGHT_BASIS[0] + vy * RIGHT_BASIS[1] + vz * RIGHT_BASIS[2]) / rx
    lu = (vx * UP_BASIS[0] + vy * UP_BASIS[1] + vz * UP_BASIS[2]) / ry
    lf = (vx * FRONT_BASIS[0] + vy * FRONT_BASIS[1] + vz * FRONT_BASIS[2]) / rz
    k0 = np.sqrt(lr * lr + lu * lu + lf * lf + 1e-8)
    return (k0 - 1.0) * min(rx, ry, rz)


def build_pillars_skeleton(px: np.ndarray, py: np.ndarray, pz: np.ndarray):
    """
    Construct THREE asymmetric, craggy, sculptural Pillars of Creation in 3D space:
      - Pillar I (left): broad ragged lower-left dust mountain & glowing ember cleft wall,
        narrowing to a serrated rocky neck crowned with asymmetric ledges and evaporating
        gaseous globule (EGG) fingerlets (never a smooth ball).
      - Pillar II (center): monumental dark diagonal column with prominent jagged mid-shoulder
        ledge, pinched canyon notch, and a wide craggy anvil mesa crown with asymmetric
        overhangs and fine evaporating fingers.
      - Pillar III (right): ragged dark lower pedestal tapering through a sharp pinched waist
        into an irregular, dark-cored rocky crest.
    """

    def chain_sdf(nodes_ruf: list[tuple[float, float, float, float]], blend_k: float = 0.022) -> np.ndarray:
        pts = [ruf_to_xyz(r, u, f) for (r, u, f, _rad) in nodes_ruf]
        rads = [rad for (_r, _u, _f, rad) in nodes_ruf]
        d = np.full(px.shape, 10.0, dtype=np.float32)
        for i in range(len(pts) - 1):
            seg = tapered_capsule_sdf(px, py, pz, pts[i], pts[i + 1], rads[i], rads[i + 1])
            d = smin(d, seg, blend_k)
        return d

    # Pillar I — Left Pillar (broad sweeping lower-left craggy wing -> notched neck -> serrated rocky crown)
    p1_nodes = [
        (-0.48, -0.30, +0.01, 0.095),
        (-0.36, -0.11, +0.00, 0.092),
        (-0.26, +0.02, -0.01, 0.072),
        (-0.18, +0.13, -0.02, 0.046),
        (-0.15, +0.23, -0.01, 0.056),
        (-0.13, +0.32, +0.00, 0.034),
    ]
    d1 = chain_sdf(p1_nodes, blend_k=0.024)
    # Sweeping lower-left craggy rust buttress & shoulder flank
    d1 = smin(d1, ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.41, -0.17, +0.05), 0.092, 0.115, 0.076), 0.034)
    d1 = smin(d1, ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.30, -0.01, +0.03), 0.068, 0.088, 0.064), 0.028)
    # Asymmetric rocky head lobes & evaporating fingerlets (EGGs) instead of a round ball
    d1 = smin(d1, ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.19, +0.25, +0.02), 0.044, 0.062, 0.048), 0.020)
    d1 = smin(d1, ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.11, +0.29, -0.03), 0.036, 0.054, 0.042), 0.018)
    # Fine upward evaporating fingerlet on Pillar I top-left & right-cleft spur
    d1 = smin(
        d1,
        tapered_capsule_sdf(px, py, pz, ruf_to_xyz(-0.17, +0.29, +0.00), ruf_to_xyz(-0.19, +0.36, -0.02), 0.020, 0.010),
        0.014,
    )
    d1 = smin(
        d1,
        tapered_capsule_sdf(px, py, pz, ruf_to_xyz(-0.15, +0.11, -0.01), ruf_to_xyz(-0.10, +0.14, +0.00), 0.028, 0.014),
        0.016,
    )

    # Pillar II — Center Main Tall Pillar (long dark sweeping trunk -> jagged mid-shoulder -> broad craggy anvil crown)
    p2_nodes = [
        (-0.28, -0.54, +0.07, 0.098),
        (-0.16, -0.32, +0.09, 0.078),
        (-0.05, -0.11, +0.09, 0.062),
        (+0.02, +0.07, +0.09, 0.066),
        (+0.08, +0.17, +0.08, 0.044),  # Pinched neck below anvil head
        (+0.16, +0.26, +0.08, 0.062),  # Main anvil core
        (+0.21, +0.33, +0.07, 0.038),  # Upper-right crest
    ]
    d2 = chain_sdf(p2_nodes, blend_k=0.022)
    # Jagged sunlit mid-column shoulder jutting left toward Pillar I cleft (iconic in thumb_0.jpg!)
    d2 = smin(d2, ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.01, +0.13, +0.07), 0.054, 0.044, 0.052), 0.020)
    # Broad asymmetric sculpted anvil mesa lobes (angular, craggy, NOT a smooth sphere!)
    d2 = smin(d2, ellipsoid_sdf(px, py, pz, ruf_to_xyz(+0.13, +0.29, +0.05), 0.048, 0.056, 0.054), 0.020)
    d2 = smin(d2, ellipsoid_sdf(px, py, pz, ruf_to_xyz(+0.23, +0.26, +0.10), 0.052, 0.042, 0.048), 0.018)
    d2 = smin(d2, ellipsoid_sdf(px, py, pz, ruf_to_xyz(+0.19, +0.34, +0.06), 0.046, 0.032, 0.044), 0.018)
    # Evaporating fingerlets (EGGs) streaming off Pillar II's anvil crest & right flank
    d2 = smin(
        d2,
        tapered_capsule_sdf(px, py, pz, ruf_to_xyz(+0.14, +0.33, +0.05), ruf_to_xyz(+0.12, +0.39, +0.03), 0.020, 0.009),
        0.012,
    )
    d2 = smin(
        d2,
        tapered_capsule_sdf(px, py, pz, ruf_to_xyz(+0.24, +0.29, +0.09), ruf_to_xyz(+0.29, +0.33, +0.08), 0.018, 0.009),
        0.012,
    )

    # Pillar III — Right Shorter Pillar (dark lower massif -> sharp pinched waist -> irregular craggy head)
    p3_nodes = [
        (-0.04, -0.56, +0.17, 0.092),
        (+0.07, -0.36, +0.18, 0.076),
        (+0.14, -0.22, +0.17, 0.052),
        (+0.17, -0.11, +0.16, 0.024),  # Iconic ultra-pinched hourglass waist
        (+0.20, -0.01, +0.15, 0.046),  # Irregular craggy head core
        (+0.23, +0.05, +0.14, 0.028),
    ]
    d3 = chain_sdf(p3_nodes, blend_k=0.018)
    d3 = smin(d3, ellipsoid_sdf(px, py, pz, ruf_to_xyz(+0.10, -0.30, +0.20), 0.062, 0.072, 0.058), 0.022)
    d3 = smin(d3, ellipsoid_sdf(px, py, pz, ruf_to_xyz(+0.23, +0.01, +0.16), 0.038, 0.046, 0.042), 0.016)
    d3 = smin(
        d3,
        tapered_capsule_sdf(px, py, pz, ruf_to_xyz(+0.22, +0.04, +0.14), ruf_to_xyz(+0.25, +0.09, +0.13), 0.016, 0.008),
        0.012,
    )

    # Deep dark molecular base cloud anchoring ONLY the lower-left shadow corner
    d_floor = ellipsoid_sdf(px, py, pz, ruf_to_xyz(-0.24, -0.56, +0.07), 0.20, 0.14, 0.16)

    # Sharp minimum between the three columns keeps the electric-cyan valleys razor-clear!
    d_pillars = np.minimum(np.minimum(d1, d2), d3)
    d_all = smin(d_pillars, d_floor, 0.042)

    return d_all, d1, d2, d3


def write_rgb_png(path: str, rgb: np.ndarray) -> None:
    height, width, channels = rgb.shape
    assert channels == 3 and rgb.dtype == np.uint8

    bpp = 3
    raw = rgb.reshape(height, width * bpp).astype(np.int16)
    a = np.zeros_like(raw)
    a[:, bpp:] = raw[:, :-bpp]
    b = np.zeros_like(raw)
    b[1:, :] = raw[:-1, :]
    c = np.zeros_like(raw)
    c[1:, bpp:] = raw[:-1, :-bpp]

    p = a + b - c
    pa = np.abs(p - a)
    pb = np.abs(p - b)
    pc = np.abs(p - c)
    pred = np.where((pa <= pb) & (pa <= pc), a, np.where(pb <= pc, b, c))
    filtered = ((raw - pred) & 0xFF).astype(np.uint8)

    scanlines = np.empty((height, width * bpp + 1), dtype=np.uint8)
    scanlines[:, 0] = 4
    scanlines[:, 1:] = filtered

    compressed = zlib.compress(scanlines.tobytes(), level=9)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", compressed)
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png_bytes)


def generate_volume() -> None:
    t0 = time.perf_counter()
    n = GRID_N
    print(f"[pillars] Generating {n}x{n}x{n} Pillars of Creation volume (v7 Carbon High polish)...")

    axis = (np.arange(n, dtype=np.float32) + 0.5) / float(n) - 0.5
    px, py, pz = np.meshgrid(axis, axis, axis, indexing="ij")
    ux = px + 0.5
    uy = py + 0.5
    uz = pz + 0.5

    coord_r = px * RIGHT_BASIS[0] + py * RIGHT_BASIS[1] + pz * RIGHT_BASIS[2]
    coord_u = px * UP_BASIS[0] + py * UP_BASIS[1] + pz * UP_BASIS[2]
    coord_f = px * FRONT_BASIS[0] + py * FRONT_BASIS[1] + pz * FRONT_BASIS[2]

    # 1. Multi-scale 3D turbulence + anisotropic wind striations along pillar growth axis (coord_u)
    print("[pillars] Building 3D domain-warped FBM, ridged filaments, Worley billows & wind striations...")
    warp_x = build_fbm_3d(n, (4, 8, 16), (0.52, 0.30, 0.18), seed=101) - 0.5
    warp_y = build_fbm_3d(n, (4, 8, 16), (0.52, 0.30, 0.18), seed=202) - 0.5
    warp_z = build_fbm_3d(n, (4, 8, 16), (0.52, 0.30, 0.18), seed=303) - 0.5

    fbm_detail = build_fbm_3d(n, (8, 16, 32, 64), (0.40, 0.28, 0.19, 0.13), seed=404)
    ridged_hi = build_ridged_3d(n, (8, 16, 32, 64), (0.30, 0.28, 0.24, 0.18), seed=505)
    worley_coarse = build_worley_billow_3d(n, cells=14, seed=606)
    worley_fine = build_worley_billow_3d(n, cells=28, seed=707)

    w_ux = ux + 0.068 * warp_x
    w_uy = uy + 0.068 * warp_y
    w_uz = uz + 0.068 * warp_z

    fbm_warped = sample_trilinear_wrap(fbm_detail, w_ux, w_uy, w_uz)
    ridged_warped = sample_trilinear_wrap(
        ridged_hi, w_ux + 0.036 * warp_z, w_uy - 0.036 * warp_x, w_uz + 0.036 * warp_y
    )

    # Anisotropic wind striations stretched along UP_BASIS (compress perpendicular, stretch along u)
    stria_x = ux + 0.28 * (coord_r * RIGHT_BASIS[0] + coord_f * FRONT_BASIS[0]) - 0.35 * coord_u * UP_BASIS[0] + 0.04 * warp_x
    stria_y = uy + 0.28 * (coord_r * RIGHT_BASIS[1] + coord_f * FRONT_BASIS[1]) - 0.35 * coord_u * UP_BASIS[1] + 0.04 * warp_y
    stria_z = uz + 0.28 * (coord_r * RIGHT_BASIS[2] + coord_f * FRONT_BASIS[2]) - 0.35 * coord_u * UP_BASIS[2] + 0.04 * warp_z
    wind_striations = sample_trilinear_wrap(ridged_hi, stria_x, stria_y, stria_z)

    worley_billow = 0.50 * worley_coarse + 0.50 * worley_fine

    # 2. Craggy, Asymmetric Pillar Erosion (deep rocky crevices, fibrous veins, NO smooth Q-tip balls!)
    print("[pillars] Sculpting craggy asymmetric Pillars of Creation with rocky crevices & EGGs...")
    qx = px + 0.052 * warp_x + 0.020 * (fbm_warped - 0.5)
    qy = py + 0.052 * warp_y + 0.020 * (ridged_warped - 0.5)
    qz = pz + 0.052 * warp_z + 0.020 * (worley_billow - 0.5)

    sdf_raw, sdf1, sdf2, sdf3 = build_pillars_skeleton(qx, qy, qz)

    # Stronger craggy erosion + fibrous wind grooves carving dramatic cavities into the heads & trunks
    eroded_sdf = (
        sdf_raw
        + 0.046 * (0.54 - worley_billow)
        + 0.030 * (0.50 - fbm_warped)
        - 0.022 * (0.62 * ridged_warped + 0.38 * wind_striations)
    )

    core_mask = 1.0 - smoothstep(-0.024, 0.012, eroded_sdf)
    flank_wisps = (1.0 - smoothstep(-0.004, 0.034, eroded_sdf)) * np.power(
        np.clip(0.55 * ridged_warped + 0.30 * wind_striations + 0.15 * worley_billow, 0.0, 1.0), 1.65
    )

    # Deep craggy interior clumping & dark crevices inside the dust heads and trunks
    crevice_carve = 0.44 + 0.56 * np.clip(0.48 * worley_billow + 0.28 * fbm_warped + 0.24 * wind_striations, 0.0, 1.0)
    dust = np.clip(core_mask * crevice_carve * 1.24 + flank_wisps * 0.48, 0.0, 1.0)

    edge_dist = 0.5 - np.maximum(np.maximum(np.abs(px), np.abs(py)), np.abs(pz))
    dust *= smoothstep(0.002, 0.024, edge_dist)

    # 3. Strictly Top-Rear OB Starlight UV Radiative Transfer (high extinction, ZERO ambient floor!)
    print("[pillars] Pre-baking strictly top-rear UV starlight transmittance & razor-thin backlit rims...")
    # All OB stars placed ABOVE and BEHIND the pillars (coord_f <= -0.05) so front interiors stay dark espresso!
    uv_lights = [
        (ruf_to_xyz(+0.18, +0.66, -0.14), 1.35, 19.5),  # Primary OB cluster above-behind Pillar II & cleft
        (ruf_to_xyz(-0.16, +0.62, -0.10), 1.10, 18.5),  # Upper-left rear-top OB star backlighting Pillar I
        (ruf_to_xyz(+0.50, +0.34, -0.14), 0.80, 17.5),  # Right-rear star rim-lighting Pillar II right & Pillar III
        (ruf_to_xyz(-0.02, +0.44, -0.54), 0.72, 16.5),  # Deep rear cavity backlight for dramatic 360-deg orbit
    ]

    gx_d, gy_d, gz_d = np.gradient(dust, 1.0 / float(n))
    grad_mag = np.sqrt(gx_d * gx_d + gy_d * gy_d + gz_d * gz_d)
    inv_g = 1.0 / np.maximum(grad_mag, 1e-4)
    nx_d = -gx_d * inv_g
    ny_d = -gy_d * inv_g
    nz_d = -gz_d * inv_g

    n_steps = 30
    march_len = 0.48
    step_dt = march_len / float(n_steps)

    rim_energy = np.zeros((n, n, n), dtype=np.float32)
    warm_scatter = np.zeros((n, n, n), dtype=np.float32)

    for l_pos, l_weight, sigma_uv in uv_lights:
        ldx = l_pos[0] - px
        ldy = l_pos[1] - py
        ldz = l_pos[2] - pz
        l_len = np.sqrt(ldx * ldx + ldy * ldy + ldz * ldz) + 1e-5
        ldx /= l_len
        ldy /= l_len
        ldz /= l_len

        tau = np.zeros((n, n, n), dtype=np.float32)
        for s in range(1, n_steps + 1):
            dist = s * step_dt
            sx = ux + ldx * dist
            sy = uy + ldy * dist
            sz = uz + ldz * dist
            in_box = (sx >= 0.0) & (sx <= 1.0) & (sy >= 0.0) & (sy <= 1.0) & (sz >= 0.0) & (sz <= 1.0)
            samp = sample_trilinear_clamp(dust, sx, sy, sz)
            tau += np.where(in_box, samp, 0.0) * (step_dt * sigma_uv)

        t_uv = np.exp(-tau)
        t_deep = np.exp(-tau * 0.34)
        ndotl = np.clip(nx_d * ldx + ny_d * ldy + nz_d * ldz, 0.0, 1.0)

        # ZERO ambient floor on rim_energy: strictly UV-lit outer photo-evaporative boundary!
        rim_energy += l_weight * t_uv * np.power(ndotl, 1.25)
        warm_scatter += l_weight * t_deep * (0.18 + 0.82 * ndotl)

    rim_energy /= 2.30
    warm_scatter /= 2.30

    # Razor-thin glowing photo-evaporative skin hugging outer ridges & upper cap contours (leaves dark espresso interiors!)
    skin_band = smoothstep(0.025, 0.15, dust) * (1.0 - smoothstep(0.24, 0.54, dust))
    edge_ridge = np.clip((grad_mag - 2.4) / 14.5, 0.0, 1.0)
    lacy_filaments = 0.34 + 1.15 * np.power(np.clip(0.58 * ridged_warped + 0.42 * wind_striations, 0.0, 1.0), 1.38)

    # Focused height modulation so crowns & cleft ridges blaze warm gold-peach while lower trunks stay shadowy
    cap_height = 0.34 + 0.96 * smoothstep(-0.16, 0.28, coord_u)

    uv_rim = (
        rim_energy
        * (0.64 * edge_ridge + 0.36 * skin_band)
        * lacy_filaments
        * cap_height
        * 2.75
    )
    # Keep solid core interiors dark craggy espresso-mahogany while letting outer 3-4px rims blaze warmly
    uv_rim *= 1.0 - 0.80 * smoothstep(0.38, 0.78, dust)
    uv_rim = np.clip(uv_rim * smoothstep(0.002, 0.024, edge_dist), 0.0, 1.0)

    # Rich textured dark rust-mahogany / glowing copper ridges across flanks & rocky folds (velvety dark in crevices!)
    p1_rust_fold = 1.0 + 1.45 * np.exp(
        -((coord_r + 0.35) ** 2 / 0.038 + (coord_u + 0.10) ** 2 / 0.046 + (coord_f - 0.01) ** 2 / 0.058)
    )
    base_shadow = 0.30 + 0.70 * smoothstep(-0.48, -0.02, coord_u)
    craggy_veins = np.power(np.clip(0.52 * ridged_warped + 0.48 * wind_striations, 0.0, 1.0), 1.32)
    flank_skin = smoothstep(0.035, 0.24, dust) * (1.0 - 0.42 * smoothstep(0.56, 0.94, dust))

    warm_ch = (
        (0.34 + 0.66 * warm_scatter)
        * (0.58 * flank_skin + 0.42 * edge_ridge)
        * (0.24 + 1.15 * craggy_veins)
        * (0.45 + 0.55 * worley_billow)
        * p1_rust_fold
        * base_shadow
        * 1.78
    )
    warm_ch = np.clip(warm_ch * smoothstep(0.002, 0.024, edge_dist), 0.0, 1.0)

    # 4. Expansive 3D Hubble O III Sapphire-Teal-Cyan Specimen Cube Nebula (NO empty black moat!)
    print("[pillars] Sculpting full-specimen 3D O III sapphire-teal-cyan cavity nebula...")
    gas_fbm = build_fbm_3d(n, (4, 8, 16, 32), (0.42, 0.28, 0.19, 0.11), seed=808)
    gas_ridge = build_ridged_3d(n, (4, 8, 16, 32), (0.36, 0.32, 0.21, 0.11), seed=909)
    gas_warped = sample_trilinear_wrap(gas_fbm, ux + 0.095 * warp_y, uy - 0.095 * warp_z, uz + 0.095 * warp_x)
    gas_wisps = sample_trilinear_wrap(gas_ridge, ux - 0.075 * warp_z, uy + 0.075 * warp_x, uz - 0.075 * warp_y)

    # Exact 3D foreground corridor clearance: trace backward from each voxel along -FRONT_BASIS to detect
    # voxels lying directly in front of the dust pillars. Keeping that corridor clear prevents foreground
    # cyan mist from washing out the warm ember-gold pillars, while keeping all 6 outer cube walls lushly filled!
    dust_behind = np.zeros((n, n, n), dtype=np.float32)
    for s in range(1, 15):
        dist = s * 0.042
        sx = ux - FRONT_BASIS[0] * dist
        sy = uy - FRONT_BASIS[1] * dist
        sz = uz - FRONT_BASIS[2] * dist
        in_box = (sx >= 0.0) & (sx <= 1.0) & (sy >= 0.0) & (sy <= 1.0) & (sz >= 0.0) & (sz <= 1.0)
        samp = sample_trilinear_clamp(dust, sx, sy, sz)
        np.maximum(dust_behind, np.where(in_box, samp, 0.0), out=dust_behind)

    foreground_clear = 1.0 - 0.96 * smoothstep(0.03, 0.20, dust_behind)
    outer_dust_clear = smoothstep(0.010, 0.062, sdf_raw)

    # Cube-filling atmospheric O III base spanning ~80% of [-0.486, +0.486]^3 right out to the upper,
    # upper-left, right, and lower-right cube faces (zero wide empty black moat!).
    # Diagonal gradient keeps ONLY the deep lower-left void corner dark obsidian space like thumb_0.jpg.
    specimen_fill = 0.56 + 0.44 * smoothstep(-0.42, +0.36, coord_u + 0.48 * coord_r)

    # Concentrated bright electric cyan-ice crests: glowing Pillar I/II canyon, upper crown plume,
    # and lush swirling cloud banks sweeping right up to the upper-left, right & lower-right walls!
    cleft_canyon = 1.15 * np.exp(-((coord_r + 0.01) ** 2 / 0.055 + (coord_u - 0.16) ** 2 / 0.085 + (coord_f + 0.12) ** 2 / 0.14))
    upper_plume = 0.78 * np.exp(-((coord_r - 0.02) ** 2 / 0.22 + (coord_u - 0.48) ** 2 / 0.16 + (coord_f + 0.06) ** 2 / 0.24))
    right_bank = 0.82 * np.exp(-((coord_r - 0.44) ** 2 / 0.22 + (coord_u + 0.04) ** 2 / 0.26 + (coord_f + 0.04) ** 2 / 0.28))
    left_upper_bank = 0.62 * np.exp(-((coord_r + 0.46) ** 2 / 0.20 + (coord_u - 0.24) ** 2 / 0.22 + (coord_f + 0.06) ** 2 / 0.26))
    lower_right_bank = 0.66 * np.exp(-((coord_r - 0.42) ** 2 / 0.22 + (coord_u + 0.38) ** 2 / 0.18 + (coord_f + 0.02) ** 2 / 0.26))

    # Rich turbulent astronomical cloud texture: deep marine rifts beside bright lacy teal crests
    cloud_base = np.clip((gas_warped - 0.14) / 0.68, 0.0, 1.0)
    cloud_tex = np.power(cloud_base, 1.18) * (0.42 + 0.88 * np.power(np.clip(gas_wisps, 0.0, 1.0), 1.15))

    cavity_field = specimen_fill + cleft_canyon + upper_plume + right_bank + left_upper_bank + lower_right_bank

    # Dark obsidian deep-space void strictly in the lower-left corner behind/below pillar roots
    lower_left_void = 1.0 - 0.96 * smoothstep(-0.28, -0.62, coord_u + 0.56 * coord_r)

    # Tight ~1.8-voxel clean edge fade so wispy cyan clouds reach right to the 1px specimen cube walls!
    gas_box_fade = smoothstep(0.0, 0.014, edge_dist)

    gas_emission = np.clip(
        cavity_field * cloud_tex * lower_left_void * gas_box_fade * outer_dust_clear * foreground_clear * 0.72,
        0.0,
        1.0,
    )

    # 5. Pack 128x128x128 into 2048x2048 (16x8 per half) opaque lossless RGB24 PNG (color_type=2)
    print("[pillars] Packing 2048x2048 opaque RGB24 slice atlas (IHDR color_type=2, zero alpha)...")
    r_ch = np.clip(np.power(dust, 0.72) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    g_ch = np.clip(np.power(uv_rim, 0.76) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    b_ch = np.clip(np.power(gas_emission, 0.80) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    a_ch = np.clip(np.power(warm_ch, 0.78) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)

    r_ch[r_ch < 2] = 0
    g_ch[g_ch < 2] = 0
    b_ch[b_ch < 2] = 0
    a_ch[a_ch < 2] = 0

    def pack_atlas(rc: np.ndarray, gc: np.ndarray, bc: np.ndarray, ac: np.ndarray) -> np.ndarray:
        half_h = TILES_Y * n
        atlas = np.zeros((half_h * 2, TILES_X * n, 3), dtype=np.uint8)
        for k in range(n):
            tx = k % TILES_X
            ty = k // TILES_X
            y0, y1 = ty * n, (ty + 1) * n
            x0, x1 = tx * n, (tx + 1) * n
            # Top half (y = 0..1023): R=dust, G=uv_rim, B=gas_emission (O III cyan-teal gas)
            atlas[y0:y1, x0:x1, 0] = rc[:, :, k].T
            atlas[y0:y1, x0:x1, 1] = gc[:, :, k].T
            atlas[y0:y1, x0:x1, 2] = bc[:, :, k].T
            # Bottom half (y = 1024..2047): R=warm_ch, G=0, B=0
            atlas[half_h + y0 : half_h + y1, x0:x1, 0] = ac[:, :, k].T
        return atlas

    atlas = pack_atlas(r_ch, g_ch, b_ch, a_ch)
    write_rgb_png(OUT_PATH, atlas)
    size_bytes = os.path.getsize(OUT_PATH)
    size_mb = size_bytes / (1024 * 1024)
    print(f"[pillars] Initial lossless RGB24 PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    if size_mb > 2.05:
        print("[pillars] Applying gentle 7-bit quantization (step=2) to stay <= 2.05 MB...")
        atlas = pack_atlas(r_ch & 0xFE, g_ch & 0xFE, b_ch & 0xFE, a_ch & 0xFC)
        write_rgb_png(OUT_PATH, atlas)
        size_bytes = os.path.getsize(OUT_PATH)
        size_mb = size_bytes / (1024 * 1024)
        print(f"[pillars] Quantized lossless RGB24 PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    if size_mb > 2.15:
        print("[pillars] Applying gentle 6-bit quantization (step=4) to stay <= 2.15 MB...")
        atlas = pack_atlas(r_ch & 0xFC, g_ch & 0xFC, b_ch & 0xFC, a_ch & 0xF8)
        write_rgb_png(OUT_PATH, atlas)
        size_bytes = os.path.getsize(OUT_PATH)
        size_mb = size_bytes / (1024 * 1024)
        print(f"[pillars] Final lossless RGB24 PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    with open(OUT_PATH, "rb") as f:
        hdr = f.read(29)
    ihdr_w, ihdr_h, ihdr_depth, ihdr_ctype = struct.unpack(">IIBB", hdr[16:26])
    assert ihdr_ctype == 2, f"Expected opaque RGB24 color_type=2, got {ihdr_ctype}"

    elapsed = time.perf_counter() - t0
    print(
        f"[pillars] Done in {elapsed:.1f}s -> {OUT_PATH} ({size_mb:.2f} MB, {ihdr_w}x{ihdr_h} bit_depth={ihdr_depth} color_type={ihdr_ctype})\n"
        f"          Channel stats: dust(nz={np.mean(r_ch > 0)*100:.1f}%, max={r_ch.max()}), "
        f"rim(nz={np.mean(g_ch > 0)*100:.1f}%, max={g_ch.max()}), "
        f"gas(nz={np.mean(b_ch > 0)*100:.1f}%, max={b_ch.max()}), "
        f"warm(nz={np.mean(a_ch > 0)*100:.1f}%, max={a_ch.max()})"
    )


if __name__ == "__main__":
    generate_volume()
