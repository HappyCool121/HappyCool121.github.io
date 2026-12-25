#!/usr/bin/env node
/**
 * Generates a crisp 1200x630 Open Graph preview card (assets/img/og-card.png)
 * matching the ultra-minimalist v2 portfolio aesthetic:
 * pure #FFFFFF studio ground, plain quiet daylight fluted glass crown,
 * 100% JetBrains Mono "I like to build" typography, and the Monochrome
 * Dot- & Ring-Matrix 3D Earth Globe rendered from the real 240x120 landmask.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { getEarthLandMask } from '../assets/js/monochrome-globe.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'assets', 'img', 'og-card.png');

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

async function launchBrowser() {
  for (const executablePath of CHROME_CANDIDATES) {
    try {
      return await chromium.launch({ headless: true, executablePath });
    } catch {
      // try next candidate
    }
  }
  return chromium.launch({ headless: true, channel: 'chrome' });
}

const OG_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    background: #ffffff;
    color: #0f141e;
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .fluted-crown {
    width: 100%;
    height: 98px;
    background:
      linear-gradient(180deg, rgba(255,255,255,0) 42%, #ffffff 100%),
      repeating-linear-gradient(
        98deg,
        rgba(255,255,255,0.92) 0px,
        rgba(232,240,255,0.60) 7px,
        rgba(154,178,255,0.28) 20px,
        rgba(122,148,232,0.34) 34px,
        rgba(255,255,255,0.96) 44px
      ),
      linear-gradient(108deg, #d8e4ff 0%, #a4baff 38%, #edf4ff 68%, #c0d0ff 100%);
  }
  .stage {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 420px;
    align-items: center;
    padding: 0 92px 24px 96px;
    gap: 48px;
  }
  .copy {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .coord {
    font-size: 13px;
    letter-spacing: 0.08em;
    color: #8a93a4;
  }
  .coord span {
    color: #2233ff;
    margin-left: 10px;
  }
  h1 {
    font-size: 46px;
    font-weight: 400;
    letter-spacing: -0.03em;
    line-height: 1.15;
    color: #0f141e;
  }
  .sub {
    font-size: 15px;
    line-height: 1.75;
    color: #4a5260;
    max-width: 34ch;
  }
  .globe-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #og-globe {
    width: 376px;
    height: 376px;
    display: block;
  }
  .footer-line {
    padding: 0 96px 34px 96px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    letter-spacing: 0.05em;
    color: #8a93a4;
  }
  .footer-line .url {
    color: #2233ff;
  }
</style>
</head>
<body>
  <div class="fluted-crown"></div>
  <div class="stage">
    <div class="copy">
      <div class="coord">imari · @happycool121<span>+</span></div>
      <h1>I like to build</h1>
      <p class="sub">optical shaders, metal-cpp geodesics, spatial ai canvases, swiftui products &amp; systems.</p>
    </div>
    <div class="globe-wrap">
      <canvas id="og-globe" width="752" height="752"></canvas>
    </div>
  </div>
  <div class="footer-line">
    <span>01 slarp · 02 fluted glass · 03 iris · 04 canvas · 07 adrouter</span>
    <span class="url">happycool121.github.io</span>
  </div>
</body>
</html>`;

const mask = Array.from(getEarthLandMask());
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(OG_HTML, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });
  await page.evaluate((maskArr) => {
    const canvas = document.getElementById('og-globe');
    const ctx = canvas.getContext('2d', { alpha: true });
    const size = 376;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const MASK_W = 240;
    const MASK_H = 120;
    const gridN = 41;
    const pad = size * 0.032;
    const usable = size - pad * 2;
    const cellStep = usable / (gridN - 1);
    const half = (gridN - 1) * 0.5;
    const yaw = (96 * Math.PI) / 180;
    const tilt = (18 * Math.PI) / 180;
    const cosP = Math.cos(tilt);
    const sinP = Math.sin(tilt);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const sampleLand = (lat, lon) => {
      const u = ((lon / (Math.PI * 2) + 0.5) * MASK_W) - 0.5;
      const v = ((0.5 - lat / Math.PI) * MASK_H) - 0.5;
      const c0 = ((Math.floor(u) % MASK_W) + MASK_W) % MASK_W;
      const c1 = (c0 + 1) % MASK_W;
      const r0 = Math.max(0, Math.min(MASK_H - 1, Math.floor(v)));
      const r1 = Math.max(0, Math.min(MASK_H - 1, r0 + 1));
      const fu = u - Math.floor(u);
      const fv = Math.max(0, Math.min(1, v - Math.floor(v)));
      const top = maskArr[r0 * MASK_W + c0] + (maskArr[r0 * MASK_W + c1] - maskArr[r0 * MASK_W + c0]) * fu;
      const bot = maskArr[r1 * MASK_W + c0] + (maskArr[r1 * MASK_W + c1] - maskArr[r1 * MASK_W + c0]) * fu;
      return top + (bot - top) * fv;
    };

    const sparkles = new Map([
      ['21,16', [34, 51, 255]],
      ['22,17', [14, 165, 233]],
      ['20,17', [236, 72, 153]],
      ['23,16', [245, 158, 11]],
    ]);

    for (let iy = 0; iy < gridN; iy += 1) {
      const ny = (iy - half) / half;
      const py = pad + iy * cellStep;
      for (let ix = 0; ix < gridN; ix += 1) {
        const nx = (ix - half) / half;
        const r2 = nx * nx + ny * ny;
        if (r2 > 0.996) continue;
        const nz = Math.sqrt(Math.max(0.0001, 1 - r2));
        const limb = Math.pow(nz, 0.55);

        const y1 = -ny * cosP + nz * sinP;
        const z1 = ny * sinP + nz * cosP;
        const wx = nx * cosY + z1 * sinY;
        const wz = -nx * sinY + z1 * cosY;
        const lat = Math.asin(Math.max(-1, Math.min(1, y1)));
        const lon = Math.atan2(wx, wz);

        const land = sampleLand(lat, lon);
        const px = pad + ix * cellStep;
        const sp = sparkles.get(`${ix},${iy}`);
        const rgb = sp || [17, 19, 24];

        if (land >= 0.25) {
          const landStrength = Math.min(1, (land - 0.20) / 0.72);
          const outerR = cellStep * (0.21 + 0.165 * limb * landStrength);
          const lw = Math.max(0.95, cellStep * (0.115 + 0.055 * limb));
          const strokeR = Math.max(0.85, outerR - lw * 0.5);
          const alpha = Math.min(1, 0.42 + 0.58 * landStrength * Math.pow(nz, 0.35));
          ctx.beginPath();
          ctx.arc(px, py, strokeR, 0, Math.PI * 2);
          ctx.lineWidth = lw;
          ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
          ctx.stroke();
        } else {
          const dotR = cellStep * (0.058 + 0.075 * limb);
          const alpha = 0.14 + 0.30 * limb;
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    }
  }, mask);

  await page.screenshot({ path: OUT_PATH, type: 'png' });
  console.log(`Generated minimalist OG card: ${OUT_PATH}`);
} finally {
  await browser.close();
}
