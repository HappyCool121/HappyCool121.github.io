#!/usr/bin/env python3
"""
Deterministic Offline 3D Volumetric Pillars of Creation Generator (v7)

Sculpts a high-detail 128x128x128 volumetric nebula faithful to Denys Bondartsov's
(@ZimOby) procedural Pillars of Creation cube and Hubble M16 Eagle Nebula imagery,
packing all 128 Z-slices into a 2048x1024 (16x8) lossless RGBA PNG slice atlas
(assets/img/pillars-volume.png, <= 2.2 MB) for real-time 60 FPS WebGL2 TEXTURE_3D
volumetric raymarching.

Channels (strictly un-premultiplied RGBA8):
  - R: Dense molecular pillar dust extinction density
  - G: Pre-baked 3D photo-evaporative UV starlight rim & lacy ember-gold-ivory ridges
  - B: Ionized O III cyan-teal background & flanking cavity emission gas (clear in front of pillars)
  - A: Warm burnt-sienna / copper subsurface dust scattering along craggy flanks & folds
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


def sphere_sdf(px: np.ndarray, py: np.ndarray, pz: np.ndarray, center: np.ndarray, radius: float) -> np.ndarray:
    dx = px - center[0]
    dy = py - center[1]
    dz = pz - center[2]
    return np.sqrt(dx * dx + dy * dy + dz * dz) - radius


def build_pillars_skeleton(px: np.ndarray, py: np.ndarray, pz: np.ndarray):
    """
    Construct THREE clearly separated, sculptural Pillars of Creation in 3D space:
      - Pillar I (left): broad glowing lower-left ember flank -> narrow cleft neck -> bulbous head
      - Pillar II (center): longest diagonal dark obsidian shaft -> sunlit mid-shoulder -> anvil crown
      - Pillar III (right): dark lower pedestal -> pinched narrow waist -> compact rounded head
    Positioned slightly forward of the rear cyan cavity so O III gas glows cleanly behind & between them.
    """

    def chain_sdf(nodes_ruf: list[tuple[float, float, float, float]], blend_k: float = 0.022) -> np.ndarray:
        pts = [ruf_to_xyz(r, u, f) for (r, u, f, _rad) in nodes_ruf]
        rads = [rad for (_r, _u, _f, rad) in nodes_ruf]
        d = np.full(px.shape, 10.0, dtype=np.float32)
        for i in range(len(pts) - 1):
            seg = tapered_capsule_sdf(px, py, pz, pts[i], pts[i + 1], rads[i], rads[i + 1])
            d = smin(d, seg, blend_k)
        return d

    # Pillar I — Left Pillar (ragged sweeping lower-left dust wing -> slender cleft waist -> eroded bulbous head)
    p1_nodes = [
        (-0.46, -0.28, +0.01, 0.088),
        (-0.36, -0.11, +0.00, 0.086),
        (-0.26, +0.03, -0.01, 0.070),
        (-0.19, +0.14, -0.02, 0.048),
        (-0.14, +0.25, -0.01, 0.068),
        (-0.12, +0.33, +0.00, 0.044),
    ]
    d1 = chain_sdf(p1_nodes, blend_k=0.026)
    # Iconic lower-left fiery rust buttress / fold
    d1 = smin(d1, sphere_sdf(px, py, pz, ruf_to_xyz(-0.40, -0.16, +0.07), 0.072), 0.034)
    # Eroded left-side ear on Pillar I head
    d1 = smin(d1, sphere_sdf(px, py, pz, ruf_to_xyz(-0.20, +0.28, +0.01), 0.040), 0.020)

    # Pillar II — Center Main Tall Pillar (long dark sweeping trunk -> mid-shoulder -> broad anvil head)
    p2_nodes = [
        (-0.28, -0.52, +0.08, 0.095),
        (-0.15, -0.30, +0.10, 0.074),
        (-0.04, -0.10, +0.10, 0.060),
        (+0.03, +0.07, +0.10, 0.064),
        (+0.09, +0.17, +0.09, 0.046),  # Pinched neck below anvil head
        (+0.17, +0.27, +0.09, 0.076),  # Broad craggy anvil crown head
        (+0.21, +0.34, +0.08, 0.054),  # Top glowing crest
    ]
    d2 = chain_sdf(p2_nodes, blend_k=0.024)
    # Sunlit mid-column shoulder jutting slightly toward Pillar I cleft
    d2 = smin(d2, sphere_sdf(px, py, pz, ruf_to_xyz(-0.01, +0.12, +0.08), 0.048), 0.022)
    # Broad anvil overhang & evaporating crest fingerlets
    d2 = smin(d2, sphere_sdf(px, py, pz, ruf_to_xyz(+0.24, +0.25, +0.11), 0.044), 0.022)
    d2 = smin(d2, sphere_sdf(px, py, pz, ruf_to_xyz(+0.13, +0.33, +0.06), 0.040), 0.020)

    # Pillar III — Right Shorter Pillar (ragged dark lower cloud -> pinched waist -> compact rounded head)
    p3_nodes = [
        (-0.04, -0.54, +0.18, 0.088),
        (+0.07, -0.35, +0.19, 0.074),
        (+0.15, -0.22, +0.18, 0.050),
        (+0.18, -0.11, +0.17, 0.026),  # Iconic ultra-pinched waist
        (+0.21, -0.01, +0.16, 0.054),  # Compact rounded bulbous head
        (+0.23, +0.05, +0.15, 0.036),
    ]
    d3 = chain_sdf(p3_nodes, blend_k=0.020)
    d3 = smin(d3, sphere_sdf(px, py, pz, ruf_to_xyz(+0.11, -0.29, +0.21), 0.054), 0.024)

    # Organic deep dark molecular floor ONLY in the far lower-left shadow (no neat horizontal tube bar!)
    d_floor = sphere_sdf(px, py, pz, ruf_to_xyz(-0.24, -0.54, +0.08), 0.145)

    # Sharp minimum between the three columns preserves deep electric-cyan canyons!
    d_pillars = np.minimum(np.minimum(d1, d2), d3)
    d_all = smin(d_pillars, d_floor, 0.045)

    return d_all, d1, d2, d3


def write_rgba_png(path: str, rgba: np.ndarray) -> None:
    height, width, channels = rgba.shape
    assert channels == 4 and rgba.dtype == np.uint8

    bpp = 4
    raw = rgba.reshape(height, width * bpp).astype(np.int16)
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

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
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
    print(f"[pillars] Generating {n}x{n}x{n} volumetric Pillars of Creation atlas (v7 ember + cyan cavity)...")

    axis = (np.arange(n, dtype=np.float32) + 0.5) / float(n) - 0.5
    px, py, pz = np.meshgrid(axis, axis, axis, indexing="ij")
    ux = px + 0.5
    uy = py + 0.5
    uz = pz + 0.5

    coord_r = px * RIGHT_BASIS[0] + py * RIGHT_BASIS[1] + pz * RIGHT_BASIS[2]
    coord_u = px * UP_BASIS[0] + py * UP_BASIS[1] + pz * UP_BASIS[2]
    coord_f = px * FRONT_BASIS[0] + py * FRONT_BASIS[1] + pz * FRONT_BASIS[2]

    # 1. Multi-scale 3D procedural turbulence
    print("[pillars] Building 3D domain-warped FBM, ridged filaments & Worley billows...")
    warp_x = build_fbm_3d(n, (4, 8, 16), (0.55, 0.30, 0.15), seed=101) - 0.5
    warp_y = build_fbm_3d(n, (4, 8, 16), (0.55, 0.30, 0.15), seed=202) - 0.5
    warp_z = build_fbm_3d(n, (4, 8, 16), (0.55, 0.30, 0.15), seed=303) - 0.5

    fbm_detail = build_fbm_3d(n, (8, 16, 32, 64), (0.45, 0.28, 0.17, 0.10), seed=404)
    ridged_hi = build_ridged_3d(n, (8, 16, 32, 64), (0.34, 0.30, 0.22, 0.14), seed=505)
    worley_coarse = build_worley_billow_3d(n, cells=14, seed=606)
    worley_fine = build_worley_billow_3d(n, cells=26, seed=707)

    w_ux = ux + 0.065 * warp_x
    w_uy = uy + 0.065 * warp_y
    w_uz = uz + 0.065 * warp_z

    fbm_warped = sample_trilinear_wrap(fbm_detail, w_ux, w_uy, w_uz)
    ridged_warped = sample_trilinear_wrap(
        ridged_hi, w_ux + 0.035 * warp_z, w_uy - 0.035 * warp_x, w_uz + 0.035 * warp_y
    )
    worley_billow = 0.56 * worley_coarse + 0.44 * worley_fine

    # 2. Domain-warped 3D Pillar Skeleton + Sharp Craggy Erosion
    print("[pillars] Sculpting 3 distinct Pillars of Creation with craggy molecular dust...")
    qx = px + 0.044 * warp_x + 0.016 * (fbm_warped - 0.5)
    qy = py + 0.044 * warp_y + 0.016 * (ridged_warped - 0.5)
    qz = pz + 0.044 * warp_z + 0.016 * (worley_billow - 0.5)

    sdf_raw, sdf1, sdf2, sdf3 = build_pillars_skeleton(qx, qy, qz)

    eroded_sdf = (
        sdf_raw
        + 0.036 * (0.52 - worley_billow)
        + 0.024 * (0.50 - fbm_warped)
        - 0.018 * ridged_warped
    )

    core_mask = 1.0 - smoothstep(-0.026, 0.014, eroded_sdf)
    flank_wisps = (1.0 - smoothstep(-0.004, 0.034, eroded_sdf)) * np.power(
        np.clip(0.62 * ridged_warped + 0.38 * worley_billow, 0.0, 1.0), 1.65
    )

    clump_mod = 0.56 + 0.44 * np.clip(0.55 * worley_billow + 0.45 * fbm_warped, 0.0, 1.0)
    dust = np.clip(core_mask * clump_mod * 1.18 + flank_wisps * 0.50, 0.0, 1.0)

    edge_dist = 0.5 - np.maximum(np.maximum(np.abs(px), np.abs(py)), np.abs(pz))
    dust *= smoothstep(0.004, 0.044, edge_dist)

    # 3. Pre-baked 3D Radiative UV Starlight Raymarch (real multi-source optical depth)
    print("[pillars] Pre-baking 3D UV radiative starlight transmittance & blazing ember-gold rims...")
    uv_lights = [
        (ruf_to_xyz(+0.18, +0.62, +0.08), 1.30, 10.2),  # Blazing OB cluster above Pillar II & upper cleft
        (ruf_to_xyz(-0.14, +0.58, +0.18), 1.05, 9.6),   # Upper-left front-grazing OB star lighting Pillar I & cleft
        (ruf_to_xyz(+0.48, +0.26, +0.16), 0.78, 9.2),   # Right-cavity star lighting Pillar III & Pillar II right
        (ruf_to_xyz(+0.02, +0.42, -0.46), 0.72, 9.0),   # Rear-cavity backlight for rich 360-deg orbit
    ]

    gx_d, gy_d, gz_d = np.gradient(dust, 1.0 / float(n))
    grad_mag = np.sqrt(gx_d * gx_d + gy_d * gy_d + gz_d * gz_d)
    inv_g = 1.0 / np.maximum(grad_mag, 1e-4)
    nx_d = -gx_d * inv_g
    ny_d = -gy_d * inv_g
    nz_d = -gz_d * inv_g

    n_steps = 28
    march_len = 0.46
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
        t_deep = np.exp(-tau * 0.36)
        ndotl = np.clip(nx_d * ldx + ny_d * ldy + nz_d * ldz, 0.0, 1.0)

        rim_energy += l_weight * t_uv * (0.24 + 0.76 * np.power(ndotl, 0.95))
        warm_scatter += l_weight * t_deep * (0.38 + 0.62 * ndotl)

    rim_energy /= 2.35
    warm_scatter /= 2.35

    # Crisp lacy photo-evaporative rim hugging ONLY outer ridges & upper cap contours (leaves dark rust pockets inside heads!)
    skin_band = smoothstep(0.03, 0.14, dust) * (1.0 - smoothstep(0.24, 0.56, dust))
    edge_ridge = np.clip(grad_mag / 16.5, 0.0, 1.0)
    lacy_filaments = 0.22 + 1.25 * np.power(np.clip(ridged_warped, 0.0, 1.0), 1.55)

    cap_height = 0.36 + 0.92 * smoothstep(-0.10, 0.28, coord_u)
    cleft_glow = np.exp(-((coord_r + 0.11) ** 2 / 0.015 + (coord_u - 0.14) ** 2 / 0.025 + (coord_f - 0.03) ** 2 / 0.040))
    cap1_glow = np.exp(-((coord_r + 0.14) ** 2 / 0.018 + (coord_u - 0.25) ** 2 / 0.022 + (coord_f - 0.00) ** 2 / 0.036))
    cap2_glow = np.exp(-((coord_r - 0.17) ** 2 / 0.022 + (coord_u - 0.27) ** 2 / 0.022 + (coord_f - 0.10) ** 2 / 0.038))
    cap3_glow = np.exp(-((coord_r - 0.21) ** 2 / 0.013 + (coord_u + 0.00) ** 2 / 0.015 + (coord_f - 0.17) ** 2 / 0.030))
    crown_boost = 0.82 + 1.05 * cleft_glow + 0.95 * cap1_glow + 1.15 * cap2_glow + 0.60 * cap3_glow

    uv_rim = (
        rim_energy
        * (0.68 * edge_ridge + 0.32 * skin_band)
        * lacy_filaments
        * cap_height
        * crown_boost
        * 1.48
    )
    uv_rim *= 1.0 - 0.68 * smoothstep(0.48, 0.90, dust)
    uv_rim = np.clip(uv_rim * smoothstep(0.004, 0.042, edge_dist), 0.0, 1.0)

    # Rich warm copper/rust/ember flank scattering (strong on Pillar I & upper/mid ridges, DEEP SHADOWED at bottom base!)
    p1_rust_fold = 1.0 + 1.35 * np.exp(
        -((coord_r + 0.34) ** 2 / 0.032 + (coord_u + 0.10) ** 2 / 0.040 + (coord_f - 0.02) ** 2 / 0.050)
    )
    # Deeply shadow the bottom molecular base (u < -0.25) so trunks fade into dramatic velvety obsidian like thumb_0.jpg
    base_shadow = 0.22 + 0.78 * smoothstep(-0.46, -0.06, coord_u)
    flank_only = smoothstep(0.04, 0.24, dust) * (1.0 - 0.56 * smoothstep(0.48, 0.90, dust))
    warm_ch = (
        warm_scatter
        * (0.62 * flank_only + 0.38 * edge_ridge)
        * (0.38 + 0.92 * np.power(np.clip(ridged_warped, 0.0, 1.0), 1.25))
        * (0.48 + 0.52 * worley_billow)
        * p1_rust_fold
        * base_shadow
        * 1.62
    )
    warm_ch = np.clip(warm_ch * smoothstep(0.004, 0.042, edge_dist), 0.0, 1.0)

    # 4. Ionized O III Cyan-Teal Cavity Gas — EXPANSIVE BEHIND & FLANKING THE PILLARS!
    print("[pillars] Sculpting expansive 3D O III cyan-teal background cavity nebula...")
    gas_fbm = build_fbm_3d(n, (4, 8, 16, 32), (0.44, 0.28, 0.18, 0.10), seed=808)
    gas_ridge = build_ridged_3d(n, (4, 8, 16, 32), (0.38, 0.32, 0.20, 0.10), seed=909)
    gas_warped = sample_trilinear_wrap(gas_fbm, ux + 0.095 * warp_y, uy - 0.095 * warp_z, uz + 0.095 * warp_x)
    gas_wisps = sample_trilinear_wrap(gas_ridge, ux - 0.075 * warp_z, uy + 0.075 * warp_x, uz - 0.075 * warp_y)

    behind_pillars_mask = smoothstep(+0.16, -0.10, coord_f)
    outer_flank_mask = smoothstep(0.014, 0.078, sdf_raw)
    spatial_clearance = np.clip(behind_pillars_mask + 0.62 * smoothstep(0.08, 0.22, sdf_raw), 0.0, 1.0)

    broad_cavity = 0.52 + 0.55 * smoothstep(-0.46, 0.20, coord_u + 0.44 * coord_r)

    # Lush swirling O III cyan clouds filling upper-top, upper-left, cleft, and broad right nebula expanse
    cleft_cyan = 1.25 * np.exp(-((coord_r + 0.01) ** 2 / 0.065 + (coord_u - 0.18) ** 2 / 0.090 + (coord_f + 0.18) ** 2 / 0.105))
    right_expanse = 1.22 * np.exp(-((coord_r - 0.38) ** 2 / 0.115 + (coord_u + 0.04) ** 2 / 0.155 + (coord_f + 0.08) ** 2 / 0.13))
    top_crown_cloud = 1.15 * np.exp(-((coord_r - 0.02) ** 2 / 0.125 + (coord_u - 0.44) ** 2 / 0.095 + (coord_f + 0.14) ** 2 / 0.12))
    left_upper_cloud = 0.92 * np.exp(-((coord_r + 0.40) ** 2 / 0.105 + (coord_u - 0.18) ** 2 / 0.115 + (coord_f + 0.12) ** 2 / 0.12))
    lower_right_mist = 0.88 * np.exp(-((coord_r - 0.36) ** 2 / 0.105 + (coord_u + 0.32) ** 2 / 0.095 + (coord_f + 0.06) ** 2 / 0.12))

    cloud_tex = np.clip((gas_warped - 0.18) / 0.64, 0.0, 1.0)
    cloud_tex = np.power(cloud_tex, 1.12) * (0.46 + 0.86 * np.power(np.clip(gas_wisps, 0.0, 1.0), 1.1))

    cavity_field = broad_cavity * behind_pillars_mask + cleft_cyan + right_expanse + top_crown_cloud + left_upper_cloud + lower_right_mist

    # Keep bottom-left space corner dark velvet void like thumb_0.jpg
    lower_left_void = 1.0 - 0.96 * smoothstep(-0.26, -0.56, coord_u + 0.46 * coord_r)

    gas_box_fade = smoothstep(0.002, 0.032, edge_dist)

    gas_emission = np.clip(
        cavity_field * cloud_tex * lower_left_void * gas_box_fade * outer_flank_mask * spatial_clearance * 1.08,
        0.0,
        1.0,
    )

    # 5. Pack 128x128x128 into 2048x1024 (16x8) lossless RGBA8 PNG slice atlas
    print("[pillars] Packing 16x8 slice atlas (2048x1024)...")
    r_ch = np.clip(np.power(dust, 0.72) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    g_ch = np.clip(np.power(uv_rim, 0.78) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    b_ch = np.clip(np.power(gas_emission, 0.82) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)
    a_ch = np.clip(np.power(warm_ch, 0.80) * 255.0 + 0.5, 0.0, 255.0).astype(np.uint8)

    r_ch[r_ch < 2] = 0
    g_ch[g_ch < 2] = 0
    b_ch[b_ch < 2] = 0
    a_ch[a_ch < 2] = 0

    def pack_atlas(rc: np.ndarray, gc: np.ndarray, bc: np.ndarray, ac: np.ndarray) -> np.ndarray:
        atlas = np.zeros((TILES_Y * n, TILES_X * n, 4), dtype=np.uint8)
        for k in range(n):
            tx = k % TILES_X
            ty = k // TILES_X
            y0, y1 = ty * n, (ty + 1) * n
            x0, x1 = tx * n, (tx + 1) * n
            atlas[y0:y1, x0:x1, 0] = rc[:, :, k].T
            atlas[y0:y1, x0:x1, 1] = gc[:, :, k].T
            atlas[y0:y1, x0:x1, 2] = bc[:, :, k].T
            atlas[y0:y1, x0:x1, 3] = ac[:, :, k].T
        return atlas

    atlas = pack_atlas(r_ch, g_ch, b_ch, a_ch)
    write_rgba_png(OUT_PATH, atlas)
    size_bytes = os.path.getsize(OUT_PATH)
    size_mb = size_bytes / (1024 * 1024)
    print(f"[pillars] Initial lossless PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    if size_mb > 2.05:
        print("[pillars] Applying gentle 7-bit quantization (step=2) to stay <= 2.05 MB...")
        atlas = pack_atlas(r_ch & 0xFE, g_ch & 0xFE, b_ch & 0xFE, a_ch & 0xFC)
        write_rgba_png(OUT_PATH, atlas)
        size_bytes = os.path.getsize(OUT_PATH)
        size_mb = size_bytes / (1024 * 1024)
        print(f"[pillars] Quantized lossless PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    if size_mb > 2.15:
        print("[pillars] Applying gentle 6-bit quantization (step=4) to stay <= 2.15 MB...")
        atlas = pack_atlas(r_ch & 0xFC, g_ch & 0xFC, b_ch & 0xFC, a_ch & 0xF8)
        write_rgba_png(OUT_PATH, atlas)
        size_bytes = os.path.getsize(OUT_PATH)
        size_mb = size_bytes / (1024 * 1024)
        print(f"[pillars] Final lossless PNG size: {size_mb:.2f} MB ({size_bytes:,} bytes)")

    elapsed = time.perf_counter() - t0
    print(
        f"[pillars] Done in {elapsed:.1f}s -> {OUT_PATH} ({size_mb:.2f} MB)\n"
        f"          Channel stats: dust(nz={np.mean(r_ch > 0)*100:.1f}%, max={r_ch.max()}), "
        f"rim(nz={np.mean(g_ch > 0)*100:.1f}%, max={g_ch.max()}), "
        f"gas(nz={np.mean(b_ch > 0)*100:.1f}%, max={b_ch.max()}), "
        f"warm(nz={np.mean(a_ch > 0)*100:.1f}%, max={a_ch.max()})"
    )


if __name__ == "__main__":
    generate_volume()
