#!/usr/bin/env node
/**
 * Generates an ultra-minimalist 1200x630 Open Graph preview card (assets/img/og-card.png)
 * mirroring the Solar Dark Edition (v10) Hero:
 *  - Pure unadorned 2x DPR deep ember-to-gold micro-ASCII Sun sculpture and fine
 *    pinpoint corona dot wisps fading seamlessly into #06070A obsidian space
 *  - Dominant luminous JetBrains Mono "I like to build" title + pure typographic links
 *  - Real-time WebGL2 volumetric raymarched Pillars of Creation cube framed in a 1px
 *    technical silhouette hexagon with tick marks, X/Y/Z 1/2 labels & slarp ✦ highlight
 *  - Clean outer-corner obsidian space colophon footer
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'assets', 'img', 'og-card.png');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const OG_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    background: #06070a;
    color: #f4f6fb;
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .fluted-crown {
    width: 100%;
    height: 152px;
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    background: #06070a;
  }
  .fluted-crown canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .stage {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 430px;
    align-items: center;
    padding: 0 76px 0 96px;
    gap: 32px;
  }
  .copy-col {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }
  h1 {
    font-size: 56px;
    font-weight: 400;
    letter-spacing: -0.035em;
    line-height: 1.12;
    color: #f4f6fb;
  }
  .actions {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 26px;
    font-size: 14px;
    letter-spacing: 0.03em;
    color: #a0a8ba;
  }
  .actions .arrow {
    color: #ffd84d;
    opacity: 0.92;
  }
  .nebula-wrap {
    position: relative;
    width: 422px;
    height: 422px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .nebula-wrap canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .footer-line {
    padding: 0 96px 24px 96px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    letter-spacing: 0.06em;
    color: #6d768a;
  }
  .footer-line .url {
    color: #ffb833;
  }
  .footer-line .coord-plus {
    color: #ff941a;
    margin-left: 8px;
  }
</style>
</head>
<body>
  <div class="fluted-crown" id="og-fluted-stage">
    <canvas id="og-fluted-canvas"></canvas>
  </div>
  <div class="stage">
    <div class="copy-col">
      <h1>I like to build</h1>
      <div class="actions">
        <span>github <span class="arrow">↗</span></span>
        <span>huggingface <span class="arrow">↗</span></span>
        <span>linkedin <span class="arrow">↗</span></span>
        <span>resume <span class="arrow">↗</span></span>
      </div>
    </div>
    <div class="nebula-wrap">
      <canvas id="og-pillars-webgl"></canvas>
      <canvas id="og-pillars-overlay"></canvas>
    </div>
  </div>
  <div class="footer-line">
    <span>imari · <span class="url">happycool121.github.io</span></span>
    <span>X +0.04 · Y +0.35 · Z -0.29 · 01 slarp<span class="coord-plus">+</span></span>
  </div>
  <script type="module">
    import { mountSingleLeaseFlutedGlass } from '/assets/js/fluted-glass.js';
    import { mountPillarsNebula, REST_YAW, REST_TILT } from '/assets/js/pillars-nebula.js';
    import { PROJECTS } from '/assets/data/projects.js';

    window.__ogReady = (async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const flutedStage = document.getElementById('og-fluted-stage');
      const flutedCanvas = document.getElementById('og-fluted-canvas');
      mountSingleLeaseFlutedGlass(flutedCanvas, flutedStage, 'solar_sun');

      const pillars = mountPillarsNebula(
        document.getElementById('og-pillars-webgl'),
        document.getElementById('og-pillars-overlay'),
        {
          projects: PROJECTS,
          atlasUrl: '/assets/img/pillars-volume.png',
          yaw: REST_YAW,
          tilt: REST_TILT,
          hoveredId: 'slarp',
          staticMode: true,
        },
      );
      await pillars.ready;
      pillars.render();
      return true;
    })();
  </script>
</body>
</html>`;

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/__og.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(OG_HTML);
        return;
      }
      const safeRel = urlPath.replace(/^\/+/, '');
      const fullPath = path.resolve(ROOT, safeRel);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/__og.html` });
    });
  });
}

async function launchBrowser() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  for (const executablePath of candidates) {
    if (fs.existsSync(executablePath)) {
      return chromium.launch({
        headless: true,
        executablePath,
        args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
      });
    }
  }
  return chromium.launch({ headless: true, channel: 'chrome' });
}

const { server, url } = await startServer();
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    if (window.__ogReady) await window.__ogReady;
  });
  await page.waitForTimeout(480);
  await page.screenshot({ path: OUT_PATH, type: 'png' });
  console.log(`Generated Solar Dark v10 OG card: ${OUT_PATH}`);
} finally {
  await browser.close();
  server.close();
}
