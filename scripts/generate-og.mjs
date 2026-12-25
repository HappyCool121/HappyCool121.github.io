#!/usr/bin/env node
/**
 * Generates a crisp 1200x630 Open Graph preview card (assets/img/og-card.png)
 * matching the Friday Air Daylight Studio + Fluted Glass + Botanical ASCII aesthetic.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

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
  .frame {
    position: absolute;
    inset: 28px;
    border: 1px solid #e6ebf3;
    border-radius: 26px;
    overflow: hidden;
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    background: #ffffff;
  }
  .left {
    position: relative;
    padding: 56px 52px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    z-index: 2;
  }
  .ascii {
    position: absolute;
    top: 14px;
    left: 18px;
    font-family: "Courier New", Courier, monospace;
    font-size: 11px;
    line-height: 11px;
    color: #c2d1f2;
    white-space: pre;
    pointer-events: none;
    z-index: 0;
  }
  .content {
    position: relative;
    z-index: 2;
  }
  .brand-row {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 34px;
  }
  .mark {
    display: inline-flex;
    gap: 3px;
    padding: 9px;
    border-radius: 11px;
    background: #0f141e;
  }
  .mark span {
    width: 4.5px;
    height: 18px;
    border-radius: 2px;
    display: block;
  }
  .mark span:nth-child(1) { background: #2e5bff; }
  .mark span:nth-child(2) { background: #a6eeff; }
  .mark span:nth-child(3) { background: #ffffff; }
  .handle {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 17px;
    font-weight: 600;
    color: #525b6b;
  }
  h1 {
    font-size: 62px;
    font-weight: 750;
    letter-spacing: -0.045em;
    line-height: 1.04;
    margin-bottom: 20px;
    color: #0f141e;
    text-shadow: 0 0 1px #fff, 0 0 1px #fff, 0 0 1px #fff, 0 0 1px #fff;
  }
  p {
    font-size: 22px;
    line-height: 1.48;
    color: #525b6b;
    max-width: 28ch;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    position: relative;
    z-index: 2;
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
    margin: 22px 22px 22px 0;
    border-radius: 22px;
    overflow: hidden;
    background:
      repeating-linear-gradient(
        108deg,
        rgba(255, 255, 255, 0.34) 0px,
        rgba(255, 255, 255, 0.34) 12px,
        rgba(255, 255, 255, 0.04) 12px,
        rgba(255, 255, 255, 0.04) 28px
      ),
      radial-gradient(circle at 28% 26%, #b8ecff 0%, transparent 52%),
      radial-gradient(circle at 75% 74%, #f48cc1 0%, transparent 54%),
      linear-gradient(128deg, #4c74f8 0%, #7b64fa 48%, #38b2f6 100%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 24px;
  }
  .glass-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 20px 22px;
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
    font-size: 20px;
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
  <div class="frame">
    <div class="left">
<pre class="ascii">  * . I M A R I . * + ~ :
   \   * + M A R I ~ .
     \-- * : + . ~
        .  *  :</pre>
      <div class="content">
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
        <div class="glass-sub">22 curated flagships, GPU renderers, MCP tools &amp; open-source builds.</div>
      </div>
    </div>
  </div>
</body>
</html>`;

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(OG_HTML, { waitUntil: 'load' });
  await page.screenshot({ path: OUT_PATH, type: 'png' });
  console.log(`Generated OG card: ${OUT_PATH}`);
} finally {
  await browser.close();
}
