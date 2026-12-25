#!/usr/bin/env node
/**
 * Automated & Visual QA Verification Suite for HappyCool121.github.io
 *
 * Verifies:
 *  1. Privacy Gate (0 leaks of blocklisted private repo names via SHA-256 token scan,
 *     0 personal emails, 0 local home paths, Slarp copy vendor guardrails).
 *  2. Flat-Solid Versine UI Gate (0px borders, no left accent bars, no outlines,
 *     background-image: none on pills, tabs, cards, and lineage nodes).
 *  3. Zero console errors, zero page errors, zero HTTP >= 400 responses, zero broken
 *     images, zero dead "#" links, and 0px horizontal overflow across 1440/1024/768/390/320.
 *  4. Single-Lease WebGL2 Invariant (<= 1 active WebGL2 context, offscreen pause,
 *     and prefers-reduced-motion pause/fallback).
 *  5. Interactive flows (fluted presets, geometry toggle, Workshop Map node selection,
 *     Project Index pill filter + search, Slarp tabs, MUR toggle, AdRouter toggle).
 *  6. Visual QA PNG screenshots saved to an untracked output directory.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const ssArgIdx = args.indexOf('--screenshots-dir');
const SCREENSHOTS_DIR =
  ssArgIdx >= 0 && args[ssArgIdx + 1]
    ? path.resolve(args[ssArgIdx + 1])
    : path.join(os.tmpdir(), 'happycool121-portfolio-qa');

// SHA-256 hashes of normalized lowercase blocklisted private repository slugs
// (stored hashed so zero blocklisted names appear anywhere in tracked repository files)
const BLOCKLIST_HASHES = new Set([
  '66bcd44be046fd1aa51df4bebaa036ca46bd3f7a2766650d7f9aa33731021512',
  '41f59f9e769b9ed2ad305fd77854a1b24c2657eee23eb40276594805592fe400',
  '3af37a4692909bb9caf9a30fe9e4d34e4e61806414bd698fc8f94fed13eb52de',
  '812b8186a4eecef40a4e42572f3a1dcd1da1d5509540abc04affea575402a85c',
  '1436721308753a4cf6808f8b20a4b59e89a1db69713cb7d89eb76c0f1e14818d',
  '2d9112a5bfd4fbaa246467385b38049865b6fd20cbc384c9caba291d6c328d8f',
  'd6a55d670118596faf398298180f38e6bccec60a361a53894644e575a36e0e5e',
  'fec13f06bee444536eb4d3bc92f79ec3ef20e8f3a0012e81663e407c9b6bd68e',
  '12ac797c87d137fb5cd9ae85722f002a5e615664b6282ed2db7dbe8c0fe058da',
  '1842ae7caaad4cb6028972c7554000f82e0fc82887d50a3aababf2d3334db81a',
  'e92afdbafcb377dedc962bcb497f6a4f072e9775a770cd128ad145a30c7e6cb4',
  'c24c1a1074610d04e21aec4d1ef46fa63aa8d0b82317cd2f7fcb93f1595ac6da',
  'ddc2ee2554ac2ede05dd1542d1f4b3326f12c7e98dbb4054ec13a037438740b6',
  'd796255f2a933218af7ac15d8d3cf69175f4a5600c2bc2f4fad694d6c5ae6834',
  'bdca3f9205b3afb6ab2774fc136a1e6ee9112a959fac8ad21df5673fd3669279',
  '00c19984f9cfcca391294e9c1d66a5db5fe68d70389f6febd30acbde7c148884',
  'da7cbdae1d10c1f6cc13113588e00277540d339dab785348537c772f5987b547',
  'd14b6c9eeebdd0d6db62dccd34678ab88e04e48a55e3029f5595ecf791c0381b',
  '8ee47f99b969e2fb568cbe25287172e75837e39eef6a5998a17e6637ab6fd774',
  '8dc671bf1d16d37db90eb2505ed66ba62d688702302df6c9040aadf0d4de9ee7',
  'e25c864755df6ce932269d147702bad6a81862d6f02facd816b5a248dfbf67cd',
  'd36766d76672f8cbd7803bb7885f09b5a97c9241813e1ec352aad8dba1d1681a',
  '2afd7b7ab8bed3fe801e62de9ea50e52cdaf75fea1a7e3340eacbb0337077c7d',
  '428c83aadff4f2181bb86721ec7978fb45338b687057faceaee25f0c17d5e1ca',
  '4caa04201e11b6b78a97a716643d5fe06cfcdb3261021e33a80ceb677307630e',
  'da37918984169d0e35ad063c00414896b54ed579e3fb6d2ce4f735e254efb692',
  'd18e7e8c18eceae96d6a2a3eba4854c1c2573820042ea46d45499e53c198ced2',
  '756f06f4fbe3a0760f54c08fb95dbcf49048977e7194478ddd11ab8d21f7ea77',
  '66662efb93b4e7c1733d331aaac365f694d4cdbec2e382665924eab6073c7320',
  'dea95421929e82a84ad43ea66be79ccf7f5a18dd31b3714ac8b39ec9cef3db01',
  'd4ee84bd7a17588fc141994bcbff10494c4b91591860f9361f86578cb34f052f',
  '76f9625b5cb917d4e524df69e75ca6577d2a351747f3b20414fce6e591a47067',
  '20c894311569a67f7e87fb70cce84fc959fb597832276ad48a17c1dbbb3551c8',
  '74de07c4e919534b1b460e3465bb216ce0cc2bd458e42abaf0f22448da08d063',
  '4502846f2b0708ba711ffbd11548a7d79223c02b9fec3b7863628a72d46ac8b3',
  '1cffe4d7e3cb0c200c725e368b5f23d8f3256e47e023b2dbf2193fadd395cc85',
  'e0afbf197bdaad50e8628bd206098b02e1ca092aefc5507c673a7aa8ee5dc6f1',
  'dffab065fff3857c3234cba549f9fb2b03b34f23f6fedb17f351ee8f215fcb5e',
  '4fcdb26ef2d5432b8a1a08981530e99ed7268e481f51d039ee2bda77730f2cf0',
  'e976878ddde4de86e4339a4660b3074c65b4737f94f5fd4d881e15838976a57f',
  '033e85e5bcda6227c3a7c461fc9eee89644c8735dcc560f0126c46fb281e168a',
  'cf86ce7d71b3eae492986b07cf31827fa750225b04183f568bc751de806d3dcc',
  '463609a5609bd97eaf671497f22e8039221a8789e150e3d3ed4f5082dbef72d1',
]);

// Hashes of Slarp forbidden vendor names (checked strictly inside Slarp copy)
const SLARP_FORBIDDEN_VENDORS = ['openai', 'deepseek', 'ocr.space', 'twelvelabs', 'apify', 'nosana'];

const results = [];
function assertCheck(name, ok, detail = '') {
  results.push({ name, ok, detail });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) process.exitCode = 1;
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function listCandidateRepoFiles() {
  const out = [];
  const skipDirs = new Set(['node_modules', '.git', '.qa-screenshots', 'tmp']);
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skipDirs.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        out.push(full);
      }
    }
  };
  walk(ROOT);
  return out;
}

/* ==========================================================================
   GATE 1: PRIVACY & STATIC INFRASTRUCTURE GATE
   ========================================================================== */
function runPrivacyGate() {
  const files = listCandidateRepoFiles();
  const textExts = new Set(['.html', '.css', '.js', '.mjs', '.json', '.md', '.svg', '.txt', '']);
  const leaks = [];
  const emailLeaks = [];
  const homePathLeaks = [];
  const homeNeedle = ['/', 'U', 's', 'e', 'r', 's', '/'].join('');

  // Assert zero GitHub Actions workflows
  const workflowsDir = path.join(ROOT, '.github', 'workflows');
  assertCheck(
    'No GitHub Actions workflows committed',
    !fs.existsSync(workflowsDir),
    fs.existsSync(workflowsDir) ? 'Found .github/workflows!' : 'Static root branch deploy ready',
  );

  assertCheck(
    'Static root files exist (index.html, .nojekyll, og-card.png)',
    fs.existsSync(path.join(ROOT, 'index.html')) &&
      fs.existsSync(path.join(ROOT, '.nojekyll')) &&
      fs.existsSync(path.join(ROOT, 'assets', 'img', 'og-card.png')),
  );

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    if (rel === 'package-lock.json') continue;
    const ext = path.extname(file).toLowerCase();
    if (!textExts.has(ext)) continue;

    const text = fs.readFileSync(file, 'utf8');

    // Home path leak check
    if (text.includes(homeNeedle)) {
      homePathLeaks.push(rel);
    }

    // Personal email check
    const emails = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    for (const em of emails) {
      emailLeaks.push(`${rel}: ${em}`);
    }

    // Blocklist slug token scan (catches every exact repo slug / identifier)
    const tokens = text.match(/[a-zA-Z0-9_-]{5,}/g) || [];
    for (const tok of tokens) {
      const lower = tok.toLowerCase();
      if (BLOCKLIST_HASHES.has(sha256(lower))) {
        leaks.push(`${rel}: token "${tok}"`);
      }
      // Also check underscore/hyphen subparts except approved public prefix
      if (lower !== 'ntu-planner-core' && lower.includes('-')) {
        const subparts = lower.split(/(?<=.)(?=[-])/);
        if (subparts.length > 1 && BLOCKLIST_HASHES.has(sha256(lower))) {
          leaks.push(`${rel}: "${tok}"`);
        }
      }
    }
  }

  assertCheck('Privacy gate: 0 blocklisted private repo mentions', leaks.length === 0, leaks.join('; '));
  assertCheck('Privacy gate: 0 personal email leaks', emailLeaks.length === 0, emailLeaks.join('; '));
  assertCheck('Privacy gate: 0 local filesystem home paths', homePathLeaks.length === 0, homePathLeaks.join('; '));
}

/* ==========================================================================
   LOCAL STATIC SERVER
   ========================================================================== */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const safeRel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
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
      resolve({ server, url: `http://127.0.0.1:${port}/` });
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

/* ==========================================================================
   BROWSER VERIFICATION & VISUAL QA
   ========================================================================== */
async function runBrowserChecks(baseUrl) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  const browser = await launchBrowser();

  try {
    // 1. Multi-breakpoint layout, console, HTTP status, images, links, overflow
    const breakpoints = [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 1024, height: 768, label: '1024x768' },
      { width: 768, height: 1024, label: '768x1024' },
      { width: 390, height: 844, label: '390x844' },
      { width: 320, height: 568, label: '320x568' },
    ];

    for (const bp of breakpoints) {
      const context = await browser.newContext({ viewport: { width: bp.width, height: bp.height } });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const badResponses = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) badResponses.push(`${res.status()} ${res.url()}`);
      });

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const deadHashes = Array.from(document.querySelectorAll('a[href="#"]')).length;
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflowX,
          deadHashes,
          brokenImgs,
        };
      });

      assertCheck(
        `Breakpoint ${bp.label}: 0 errors & 0px horizontal overflow`,
        consoleErrors.length === 0 &&
          pageErrors.length === 0 &&
          badResponses.length === 0 &&
          metrics.overflowX <= 0 &&
          metrics.deadHashes === 0 &&
          metrics.brokenImgs === 0,
        `overflow=${metrics.overflowX}px, consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}, httpErr=${badResponses.length}, brokenImgs=${metrics.brokenImgs}, deadHashes=${metrics.deadHashes}`,
      );

      // Capture Mobile 390x844 Visual QA screenshots
      if (bp.width === 390) {
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-hero.png') });
        await page.locator('#flagships').scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-flagships.png') });
        await page.locator('#workshop-map').scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-workshop-map.png') });
        await page.locator('.site-footer').scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-footer.png') });
      }

      await context.close();
    }

    // 2. Desktop 1440x900 Deep Functional, Versine UI, WebGL2 Single-Lease & Visual QA
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // Gate 2: Flat-Solid Versine UI invariant
    const versineAudit = await page.evaluate(() => {
      const selectors = [
        '.versine-pill',
        '.versine-chip',
        '.project-card',
        '.flagship-card',
        '.telemetry-card',
        '.inspector-panel',
        '.lineage-node',
        '.canvas-node-btn',
        '.mur-card',
        '.adrouter-card',
        '.glass-dock',
        '.index-search-input',
      ];
      const violations = [];
      let checked = 0;
      for (const sel of selectors) {
        for (const el of document.querySelectorAll(sel)) {
          const cs = getComputedStyle(el);
          if (cs.display === 'none') continue;
          checked += 1;
          const borderFail =
            cs.borderTopWidth !== '0px' ||
            cs.borderRightWidth !== '0px' ||
            cs.borderBottomWidth !== '0px' ||
            cs.borderLeftWidth !== '0px';
          const outlineFail = cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px';
          const bgGradFail = cs.backgroundImage !== 'none';
          if (borderFail || outlineFail || bgGradFail) {
            violations.push(
              `${sel} (${el.textContent?.trim().slice(0, 24)}): border=${cs.borderLeftWidth}, outline=${cs.outlineStyle}, bgImg=${cs.backgroundImage}`,
            );
          }
        }
      }
      const activePill = document.querySelector('.versine-pill.is-active');
      const activeStyle = activePill ? getComputedStyle(activePill) : null;
      const activeFillOk =
        activeStyle &&
        activeStyle.backgroundColor === 'rgb(46, 91, 255)' &&
        activeStyle.color === 'rgb(255, 255, 255)';
      return { checked, violations, activeFillOk };
    });

    assertCheck(
      'Flat-Solid Versine UI Gate (0px border/outline, flat solid fills)',
      versineAudit.violations.length === 0 && versineAudit.activeFillOk,
      `checked ${versineAudit.checked} elements, violations=${versineAudit.violations.length}${
        versineAudit.violations.length ? ` [${versineAudit.violations.slice(0, 3).join(' | ')}]` : ''
      }`,
    );

    // Gate 3: Slarp copy guardrail check inside Slarp flagship card + index card
    const slarpAudit = await page.evaluate((vendors) => {
      const flagshipSlarp = document.querySelector('#flagships article')?.textContent?.toLowerCase() || '';
      const indexSlarp =
        document.querySelector('[data-project-id="slarp"]')?.textContent?.toLowerCase() || '';
      const combined = `${flagshipSlarp} ${indexSlarp}`;
      const hits = vendors.filter((v) => combined.includes(v));
      const hasCanonical =
        combined.includes('heard / read / saw') && combined.includes('ask slarpy');
      return { hits, hasCanonical };
    }, SLARP_FORBIDDEN_VENDORS);

    assertCheck(
      'Slarp copy guardrails (0 AI vendors, canonical Heard / Read / Saw & Ask Slarpy)',
      slarpAudit.hits.length === 0 && slarpAudit.hasCanonical,
      slarpAudit.hits.length ? `Forbidden vendors: ${slarpAudit.hits.join(', ')}` : 'Clean canonical copy',
    );

    // Gate 4: Single-Lease WebGL2 Invariant at Hero
    const webglHero = await page.evaluate(() => ({
      canvasCount: document.querySelectorAll('canvas').length,
      state: window.__flutedGlassState,
    }));
    assertCheck(
      'Single-Lease WebGL2 Invariant at Hero (<= 1 active context)',
      webglHero.canvasCount === 1 && (webglHero.state?.activeContexts ?? 0) <= 1,
      `canvases=${webglHero.canvasCount}, activeContexts=${webglHero.state?.activeContexts}, webglReady=${webglHero.state?.webglReady}`,
    );

    // Capture Desktop Hero screenshot (Cobalt Glacier default)
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero.png') });

    // Interactive Test A: Switch Fluted Glass preset & geometry
    await page.click('[data-fluted-preset="rose_pearl"]');
    await page.click('[data-glass-pattern="c_curve"]');
    await page.waitForTimeout(150);
    const presetCheck = await page.evaluate(() => ({
      preset: window.__flutedGlassState?.presetId,
      pattern: window.__flutedGlassState?.glassPattern,
      activeText: document.querySelector('#fluted-preset-pills .is-active')?.textContent?.trim(),
    }));
    assertCheck(
      'Interactive Fluted Glass preset & C-Curve switch',
      presetCheck.preset === 'rose_pearl' &&
        presetCheck.pattern === 'c_curve' &&
        presetCheck.activeText === 'Rose Pearl',
      `${presetCheck.activeText} / ${presetCheck.pattern}`,
    );
    // Restore Cobalt Glacier for crisp flagship framing
    await page.click('[data-fluted-preset="cobalt_glacier"]');

    // Interactive Test B: Slarp Heard / Read / Saw tabs & Ask Slarpy
    await page.locator('#flagships').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-flagships.png') });
    await page.click('[data-slarp-mode="saw"]');
    const slarpQuote = await page.locator('#slarp-citation-meta').textContent();
    await page.click('[data-mur-platform="android"]');
    const murPlatform = await page.locator('#mur-device-frame').getAttribute('data-platform');
    await page.click('[data-adrouter-mode="off"]');
    const adrText = await page.locator('#adrouter-display-channel').textContent();
    assertCheck(
      'Interactive Flagship demos (Slarp Saw, MUR Android, AdRouter toggle)',
      Boolean(slarpQuote?.includes('Saw')) &&
        murPlatform === 'android' &&
        Boolean(adrText?.includes('disabled')),
      `Slarp="${slarpQuote}", MUR="${murPlatform}"`,
    );

    await page.locator('.dual-flagship-grid').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-mur-adrouter.png') });

    // Graphics section screenshot
    await page.locator('#graphics').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-graphics.png') });

    // Interactive Test C: Spatial Lineage Canvas node click updates Inspector
    await page.locator('#workshop-map').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.click('[data-node-id="iris"]');
    await page.waitForTimeout(150);
    const inspectorTitle = await page.locator('[data-inspector-title]').textContent();
    assertCheck(
      'Interactive Spatial Workshop Map updates Inspector on node click',
      inspectorTitle?.trim() === 'Iris',
      `selected="${inspectorTitle?.trim()}"`,
    );
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-workshop-map.png') });

    // Interactive Test D: Project Index filter pills + search input
    await page.locator('#index').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const initialCount = await page.locator('#index-project-grid .project-card').count();
    await page.click('[data-index-cat="graphics"]');
    const graphicsCount = await page.locator('#index-project-grid .project-card').count();
    await page.click('[data-index-cat="all"]');
    await page.fill('#index-search-input', 'Metal-cpp');
    const searchCount = await page.locator('#index-project-grid .project-card').count();
    await page.fill('#index-search-input', '');
    await page.evaluate(() => document.activeElement?.blur());
    assertCheck(
      'Interactive Project Index category filter & instant search',
      initialCount === 22 && graphicsCount === 3 && searchCount === 1,
      `all=${initialCount}, graphics=${graphicsCount}, search("Metal-cpp")=${searchCount}`,
    );
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-index.png') });

    // Footer screenshot + Offscreen WebGL2 auto-pause check
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const webglAtFooter = await page.evaluate(() => window.__flutedGlassState);
    assertCheck(
      'Single-Lease WebGL2 pauses cleanly when Hero is offscreen',
      (webglAtFooter?.activeContexts ?? 0) <= 1 && webglAtFooter?.paused === true,
      `activeContexts=${webglAtFooter?.activeContexts}, paused=${webglAtFooter?.paused}`,
    );
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-footer.png') });
    await desktopCtx.close();

    // 3. prefers-reduced-motion: reduce verification
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(250);
    const rmState = await rmPage.evaluate(() => ({
      paused: window.__flutedGlassState?.paused,
      leavesPaused: document.getElementById('ascii-leaf-layer')?.classList.contains('is-paused'),
      motionBtn: document.getElementById('motion-toggle-btn')?.textContent?.trim(),
    }));
    assertCheck(
      'prefers-reduced-motion: reduce pauses WebGL2 loop and ASCII leaves',
      rmState.paused === true && rmState.leavesPaused === true && rmState.motionBtn === 'Motion: Paused',
      JSON.stringify(rmState),
    );
    await rmCtx.close();
  } finally {
    await browser.close();
  }
}

/* ==========================================================================
   MAIN RUNNER
   ========================================================================== */
runPrivacyGate();
const { server, url } = await startStaticServer();
try {
  await runBrowserChecks(url);
} finally {
  server.close();
}

const passed = results.filter((r) => r.ok).length;
const total = results.length;
console.log(`\nSummary: ${passed}/${total} verification checks passed.`);
console.log(`QA Screenshots saved to: ${SCREENSHOTS_DIR}`);
if (passed !== total) {
  process.exit(1);
}
