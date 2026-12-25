#!/usr/bin/env node
/**
 * Generates a crisp 1200x630 Open Graph preview card (assets/img/og-card.png)
 * on pure full-bleed #FFFFFF (zero outer grey border) featuring an authentic
 * cherry-blossom "IMARI" ASCII canopy branch + luminous pastel fluted glass.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { CANOPY_DATA, getDecodedCanopyCells } from '../assets/js/botanical-ascii.js';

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
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    background: #ffffff;
    color: #0f141e;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif;
    overflow: hidden;
    position: relative;
  }
  #og-ascii {
    position: absolute;
    inset: 0;
    width: 1200px;
    height: 630px;
    z-index: 1;
    pointer-events: none;
  }
  .layout {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: 1.12fr 0.88fr;
    align-items: stretch;
  }
  .left {
    padding: 58px 48px 54px 62px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .brand-row {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 30px;
    align-self: flex-start;
    padding: 8px 16px 8px 10px;
    border-radius: 999px;
    background: #ffffff;
  }
  .mark {
    display: inline-flex;
    gap: 3px;
    padding: 8px;
    border-radius: 10px;
    background: #0f141e;
  }
  .mark span {
    width: 4px;
    height: 16px;
    border-radius: 2px;
    display: block;
  }
  .mark span:nth-child(1) { background: #2e5bff; }
  .mark span:nth-child(2) { background: #a6eeff; }
  .mark span:nth-child(3) { background: #ffffff; }
  .handle {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 16px;
    font-weight: 700;
    color: #0f141e;
  }
  .left-copy {
    position: relative;
    z-index: 2;
  }
  .left-copy::before {
    content: "";
    position: absolute;
    inset: -34px -48px -32px -44px;
    z-index: -1;
    pointer-events: none;
    background: radial-gradient(
      ellipse 78% 70% at 44% 52%,
      rgba(255, 255, 255, 0.93) 0%,
      rgba(255, 255, 255, 0.80) 46%,
      rgba(255, 255, 255, 0.38) 70%,
      rgba(255, 255, 255, 0) 94%
    );
  }
  h1 {
    font-size: 62px;
    font-weight: 750;
    letter-spacing: -0.045em;
    line-height: 1.04;
    margin-bottom: 20px;
    color: #0f141e;
    text-shadow: 0 0 2px #fff, 0 0 6px rgba(255, 255, 255, 0.95), 1px 0 0 #fff, -1px 0 0 #fff, 0 1px 0 #fff, 0 -1px 0 #fff;
  }
  p {
    font-size: 21px;
    line-height: 1.48;
    color: #364052;
    max-width: 28ch;
    text-shadow: 0 0 2px #fff, 0 0 6px rgba(255, 255, 255, 0.95), 1px 0 0 #fff, -1px 0 0 #fff, 0 1px 0 #fff, 0 -1px 0 #fff;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .pill {
    padding: 10px 18px;
    border-radius: 999px;
    background: #eef2f8;
    color: #1e2532;
    font-size: 15px;
    font-weight: 600;
  }
  .pill.active {
    background: #2e5bff;
    color: #ffffff;
  }
  .right {
    position: relative;
    margin: 34px 44px 34px 0;
    border-radius: 26px;
    overflow: hidden;
    background:
      repeating-linear-gradient(
        106deg,
        rgba(255, 255, 255, 0.36) 0px,
        rgba(255, 255, 255, 0.36) 11px,
        rgba(255, 255, 255, 0.04) 11px,
        rgba(255, 255, 255, 0.04) 26px
      ),
      radial-gradient(circle at 26% 24%, #b8ecff 0%, transparent 52%),
      radial-gradient(circle at 76% 74%, #f48cc1 0%, transparent 54%),
      linear-gradient(128deg, #4c74f8 0%, #7b64fa 48%, #38b2f6 100%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 24px;
  }
  .glass-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 22px 24px;
  }
  .glass-kicker {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #2e5bff;
    margin-bottom: 8px;
  }
  .glass-title {
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.025em;
    color: #0f141e;
    margin-bottom: 6px;
  }
  .glass-sub {
    font-size: 14px;
    color: #525b6b;
    line-height: 1.45;
  }
</style>
</head>
<body>
  <canvas id="og-ascii" width="2400" height="1260"></canvas>
  <div class="layout">
    <div class="left">
      <div class="left-copy">
        <div class="brand-row">
          <div class="mark"><span></span><span></span><span></span></div>
          <span class="handle">Imari · @HappyCool121</span>
        </div>
        <h1>Graphics, spatial AI &amp; native systems.</h1>
        <p>GLSL fluted glass shaders, Metal-cpp black hole raytracing, spatial canvases, and SwiftUI products.</p>
      </div>
      <div class="pills">
        <span class="pill active">happycool121.github.io</span>
        <span class="pill">GLSL · Metal</span>
        <span class="pill">Spatial AI</span>
        <span class="pill">SwiftUI</span>
      </div>
    </div>
    <div class="right">
      <div class="glass-card">
        <div class="glass-kicker">DAYLIGHT STUDIO PORTFOLIO</div>
        <div class="glass-title">Slarp · Canvas · Iris · Fluted Glass</div>
        <div class="glass-sub">22 curated builds spanning 30 public repositories, GPU shaders &amp; spatial tools.</div>
      </div>
    </div>
  </div>
</body>
</html>`;

const cells = getDecodedCanopyCells();
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(OG_HTML, { waitUntil: 'load' });
  await page.evaluate(
    ({ palette, decoded }) => {
      const canvas = document.getElementById('og-ascii');
      const ctx = canvas.getContext('2d', { alpha: true });
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, 1200, 630);
      // Crop the expressive left/top cherry-blossom branch flowing across pure #FFFFFF
      const rowPx = 8.4;
      const colPx = rowPx * 0.6;
      ctx.globalAlpha = 0.72;
      ctx.font = `700 ${(rowPx * 1.04).toFixed(2)}px "Courier New", Courier, monospace`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      const buckets = Array.from({ length: palette.length }, () => []);
      for (const cell of decoded) {
        if (cell.c > 240) continue;
        const x = -18 + cell.c * colPx;
        const y = -8 + cell.r * rowPx;
        if (x < -12 || x > 1212 || y < -12 || y > 642) continue;
        buckets[cell.k].push(cell.ch, x, y);
      }
      for (let k = 0; k < buckets.length; k += 1) {
        const list = buckets[k];
        if (!list.length) continue;
        ctx.fillStyle = palette[k];
        for (let j = 0; j < list.length; j += 3) {
          ctx.fillText(list[j], list[j + 1], list[j + 2]);
        }
      }
      ctx.globalAlpha = 1;
    },
    { palette: CANOPY_DATA.blossomPalette, decoded: cells },
  );
  await page.screenshot({ path: OUT_PATH, type: 'png' });
  console.log(`Generated OG card: ${OUT_PATH}`);
} finally {
  await browser.close();
}
