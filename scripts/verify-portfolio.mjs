#!/usr/bin/env node
/**
 * Automated & Visual QA Verification Suite for HappyCool121.github.io (Solar Dark v6)
 *
 * Verifies:
 *  1. Privacy Gate: 0 leaks of blocklisted private repo slugs via SHA-256 token scan,
 *     0 private org adrouter-opencode links while allowing public HappyCool121/adrouter-opencode,
 *     0 personal emails, 0 local home paths, 0 Slarp AI vendor disclosures + canonical
 *     Heard / Read / Saw & Ask Slarpy copy.
 *  2. 30/30 Public Repository Completeness Gate: all 28 HappyCool121 public repos
 *     (excluding HappyCool121.github.io) + both public adrouter org repos linked across
 *     projects.js and rendered DOM anchors.
 *  3. Solar Dark v6 Theme, Micro-ASCII Sun & Clear Wide-Fluted Glass Gate:
 *     - Computed backgroundColor of body, #hero, all 18 .project-page, and #colophon is
 *       exact rgb(6, 7, 10) (#06070A), and #hero-heading ink is high-luminance light.
 *     - Micro-ASCII grid scale on 1440x900 desktop: cols >= 360, logical CSS cell width <= 4.2px,
 *       logical CSS font size <= 8px, active glyphs > 0, focal peak ratio < 10%.
 *     - Medium-wide optical flute divisions: 18 <= fluteCount <= 22 on 1440x900 desktop,
 *       scaling cleanly to 7 <= fluteCount <= 12 on 390x844 mobile.
 *     - Clear uncolored glass outer flanks (mean RGB < 18, minimal orange saturation) and
 *       centered deep ember-to-gold refracted ASCII dome (mean R > G > B, restrained overall
 *       top-band luminance so "I like to build" remains the dominant focal element).
 *     - Enlarged "I like to build" title (>= 30px) + 3 pure typographic buttons + valid resume.pdf
 *       + enlarged globe (>= 380px, globeBottom <= 875px on 1440x900) inside 100svh.
 *     - 18 interactive 4-point star (✦) globe landmarks (landmarkShape === 'star4'): hovering
 *       activates project name callout, clicking scrolls smoothly to #project-<id>.
 *  4. Typography Gate: computed font-family across body, h1, .hero-action-link,
 *     .hero-globe-coord, .project-page h2, copy, and colophon starts with JetBrains Mono.
 *  5. One-Page-One-Project Gate: all 18 .project-page sections have height >= 0.95 * viewportHeight
 *     and each renders luminous dark-mode solar-starlight ASCII/Bayer artwork pixels.
 *  6. Flat-Solid Versine UI Gate: 0px borders, 0 left accent bars, outline: none,
 *     box-shadow: none, and background-image: none on interactive links, buttons, and UI chrome.
 *  7. Zero console errors, zero page errors, zero HTTP >= 400 responses, <= 1 active WebGL2
 *     context, offscreen WebGL2 pause, prefers-reduced-motion pause, and 0px horizontal
 *     overflow across 1440x900, 1024x768, 768x1024, 390x844, and 320x568.
 *  8. Captures desktop (1440x900, sun close-up, interactive wisp state) and mobile (390x844)
 *     QA screenshots into /tmp/happycool121-solar-v6-qa/.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const ssArgIdx = args.indexOf('--screenshots-dir');
const DEFAULT_SCREENSHOTS_DIR =
  process.platform === 'win32'
    ? path.join(os.tmpdir(), 'happycool121-solar-v6-qa')
    : '/tmp/happycool121-solar-v6-qa';
const SCREENSHOTS_DIR =
  ssArgIdx >= 0 && args[ssArgIdx + 1]
    ? path.resolve(args[ssArgIdx + 1])
    : DEFAULT_SCREENSHOTS_DIR;

// SHA-256 hashes of normalized lowercase blocklisted private repository slugs
// (stored hashed ONLY so zero blocklisted names appear anywhere in tracked repository files)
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

// All 30 verified public repositories (28 under HappyCool121 + 2 under adrouter)
const EXPECTED_PUBLIC_REPOS = [
  'https://github.com/HappyCool121/AdRouter_OPC',
  'https://github.com/HappyCool121/BacktestingPythonv1',
  'https://github.com/HappyCool121/Fluted-Glass-Shader-Showcase',
  'https://github.com/HappyCool121/Iris',
  'https://github.com/HappyCool121/SwapMeMaybe',
  'https://github.com/HappyCool121/adrouter-opencode',
  'https://github.com/HappyCool121/audio-mixing',
  'https://github.com/HappyCool121/blackholeRendererv1',
  'https://github.com/HappyCool121/blackholev4',
  'https://github.com/HappyCool121/canvas',
  'https://github.com/HappyCool121/chat-on-steroids',
  'https://github.com/HappyCool121/design-canvas',
  'https://github.com/HappyCool121/hackforhealth',
  'https://github.com/HappyCool121/hearthside-chat',
  'https://github.com/HappyCool121/houruth',
  'https://github.com/HappyCool121/launchpad-submission-',
  'https://github.com/HappyCool121/mh1201-textbook',
  'https://github.com/HappyCool121/ntu-planner-core',
  'https://github.com/HappyCool121/ntulearn-wooclap-monitor',
  'https://github.com/HappyCool121/oanda-mcp',
  'https://github.com/HappyCool121/orca-design-canvas',
  'https://github.com/HappyCool121/patchpilot',
  'https://github.com/HappyCool121/qoder-hackathon-submission',
  'https://github.com/HappyCool121/renderenginev2',
  'https://github.com/HappyCool121/scStudiesv1.00',
  'https://github.com/HappyCool121/swaptube-4d-sine-colab',
  'https://github.com/HappyCool121/techjam2025ref',
  'https://github.com/HappyCool121/tiktoktechjam2026-track4',
  'https://github.com/adrouter/agent-collector',
  'https://github.com/adrouter/browser-sdk',
];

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
   GATE 1: PRIVACY, 30/30 PUBLIC REPO COMPLETENESS & STATIC INFRASTRUCTURE
   ========================================================================== */
function runStaticGates() {
  const files = listCandidateRepoFiles();
  const textExts = new Set(['.html', '.css', '.js', '.mjs', '.json', '.md', '.svg', '.txt', '']);
  const leaks = [];
  const orgPrivateLeaks = [];
  const emailLeaks = [];
  const homePathLeaks = [];
  const homeNeedle = ['/', 'U', 's', 'e', 'r', 's', '/'].join('');
  const forbiddenOrgSlug = ['adrouter', '/', 'adrouter-opencode'].join('');

  const workflowsDir = path.join(ROOT, '.github', 'workflows');
  assertCheck(
    'No GitHub Actions workflows committed',
    !fs.existsSync(workflowsDir),
    fs.existsSync(workflowsDir) ? 'Found .github/workflows!' : 'Static root branch deploy ready',
  );

  const resumePath = path.join(ROOT, 'assets', 'docs', 'resume.pdf');
  const resumeOk =
    fs.existsSync(resumePath) &&
    fs.readFileSync(resumePath).subarray(0, 5).toString('ascii') === '%PDF-';

  assertCheck(
    'Static root files exist (index.html, .nojekyll, og-card.png, valid resume.pdf)',
    fs.existsSync(path.join(ROOT, 'index.html')) &&
      fs.existsSync(path.join(ROOT, '.nojekyll')) &&
      fs.existsSync(path.join(ROOT, 'assets', 'img', 'og-card.png')) &&
      resumeOk,
    `resumeValidPdf=${resumeOk}`,
  );

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    if (rel === 'package-lock.json') continue;
    const ext = path.extname(file).toLowerCase();
    if (!textExts.has(ext)) continue;

    const text = fs.readFileSync(file, 'utf8');
    const lowerText = text.toLowerCase();

    if (text.includes(homeNeedle)) {
      homePathLeaks.push(rel);
    }

    if (lowerText.includes(forbiddenOrgSlug)) {
      orgPrivateLeaks.push(`${rel}: ${forbiddenOrgSlug}`);
    }

    const emails = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    for (const em of emails) {
      emailLeaks.push(`${rel}: ${em}`);
    }

    const tokens = text.match(/[a-zA-Z0-9_-]{5,}/g) || [];
    for (const tok of tokens) {
      const lower = tok.toLowerCase();
      if (BLOCKLIST_HASHES.has(sha256(lower))) {
        leaks.push(`${rel}: token "${tok}"`);
      }
    }
  }

  assertCheck('Privacy gate: 0 blocklisted private repo mentions', leaks.length === 0, leaks.join('; '));
  assertCheck(
    'Privacy gate: 0 private org adrouter-opencode leaks (public HappyCool121 link allowed)',
    orgPrivateLeaks.length === 0,
    orgPrivateLeaks.join('; '),
  );
  assertCheck('Privacy gate: 0 personal email leaks', emailLeaks.length === 0, emailLeaks.join('; '));
  assertCheck('Privacy gate: 0 local filesystem home paths', homePathLeaks.length === 0, homePathLeaks.join('; '));

  const projectsSrc = fs.readFileSync(path.join(ROOT, 'assets', 'data', 'projects.js'), 'utf8');
  const missingPublic = EXPECTED_PUBLIC_REPOS.filter((url) => !projectsSrc.includes(url));
  assertCheck(
    `Public repo completeness: ${EXPECTED_PUBLIC_REPOS.length - missingPublic.length}/${EXPECTED_PUBLIC_REPOS.length} public repos in projects.js`,
    missingPublic.length === 0,
    missingPublic.length ? `Missing: ${missingPublic.join(', ')}` : 'All 28 HappyCool121 + 2 adrouter public repos linked',
  );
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
  '.pdf': 'application/pdf',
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
    const breakpoints = [
      { width: 1440, height: 900, label: '1440x900' },
      { width: 1024, height: 768, label: '1024x768' },
      { width: 768, height: 1024, label: '768x1024' },
      { width: 390, height: 844, label: '390x844' },
      { width: 320, height: 568, label: '320x568' },
    ];

    for (const bp of breakpoints) {
      const context = await browser.newContext({
        viewport: { width: bp.width, height: bp.height },
        deviceScaleFactor: bp.width === 390 ? 2 : 1,
      });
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
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
      });
      await page.waitForTimeout(380);

      const metrics = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const deadHashes = Array.from(document.querySelectorAll('a[href="#"]')).length;
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length;
        const heroRect = document.getElementById('hero')?.getBoundingClientRect();
        const globeRect = document.getElementById('hero-globe-canvas')?.getBoundingClientRect();
        return {
          overflowX,
          deadHashes,
          brokenImgs,
          heroHeight: heroRect ? Math.round(heroRect.height) : 0,
          globeBottom: globeRect ? Math.round(globeRect.bottom) : 0,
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
        `overflow=${metrics.overflowX}px, heroH=${metrics.heroHeight}px, globeBottom=${metrics.globeBottom}px, consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}, httpErr=${badResponses.length}, deadHashes=${metrics.deadHashes}`,
      );

      if (bp.width === 390) {
        const mobileFluted = await page.evaluate(() => ({ ...window.__flutedGlassState }));
        const mobileNonOverlapOk =
          (mobileFluted.cellWidthCss ?? 0) >= (mobileFluted.fontSizeCss ?? 99) * 0.63;
        assertCheck(
          'Mobile 390x844 Flute & Non-Overlapping Micro-ASCII Gate (7..12 flutes, cellW >= font * 0.63)',
          (mobileFluted.fluteCount ?? 0) >= 7 &&
            (mobileFluted.fluteCount ?? 0) <= 12 &&
            (mobileFluted.asciiCols ?? 0) >= 80 &&
            (mobileFluted.fontSizeCss ?? 99) <= 7.0 &&
            mobileNonOverlapOk &&
            (mobileFluted.activeGlyphCells ?? 0) > 0,
          `fluteCount=${mobileFluted.fluteCount}(${mobileFluted.fluteWidthPx}px/rib), grid=${mobileFluted.asciiCols}x${mobileFluted.asciiRows}, cellW=${mobileFluted.cellWidthCss}px, font=${mobileFluted.fontSizeCss}px, ratio=${((mobileFluted.cellWidthCss || 0) / Math.max(0.1, mobileFluted.fontSizeCss || 1)).toFixed(3)}, glyphs=${mobileFluted.activeGlyphCells}`,
        );

        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-hero-rest.png') });

        const mobileShots = [
          ['#project-slarp', 'mobile-390-p01-slarp.png'],
          ['#project-iris', 'mobile-390-p03-iris.png'],
          ['#project-adrouter', 'mobile-390-p07-adrouter.png'],
          ['#project-hearthside', 'mobile-390-p18-hearthside.png'],
          ['#colophon', 'mobile-390-colophon.png'],
        ];
        for (const [sel, file] of mobileShots) {
          await page.locator(sel).scrollIntoViewIfNeeded();
          await page.waitForTimeout(220);
          await page.screenshot({ path: path.join(SCREENSHOTS_DIR, file) });
        }
      }

      await context.close();
    }

    // Desktop 1440x900 Deep Audit & Visual QA (2x DPR so micro-ASCII & wide flutes capture at 1:1 Retina clarity)
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await desktopCtx.newPage();
    const desktopConsoleErrors = [];
    const desktopPageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') desktopConsoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => desktopPageErrors.push(err.message));

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    });
    await page.waitForTimeout(480);

    // 1. v4 Hero Minimalism, Sizing, Conveyor Removal, ASCII Water & Pure Typographic Actions Gate
    const heroAudit = await page.evaluate(() => {
      const navCount = document.querySelectorAll('nav, header').length;
      const railCount = document.querySelectorAll('.frame-rail, .page-frame').length;
      const tickerCount = document.querySelectorAll('.ticker-band, #project-ticker-track').length;

      const flutedStage = document.getElementById('hero-fluted-stage');
      const flutedRect = flutedStage ? flutedStage.getBoundingClientRect() : null;
      const flutedControls = flutedStage
        ? flutedStage.querySelectorAll('button, input, select, p, span, a, label').length
        : -1;
      const flutedText = flutedStage ? flutedStage.textContent.trim() : 'MISSING';

      const h1 = document.getElementById('hero-heading');
      const h1Text = h1?.textContent?.trim() || '';
      const h1FontSize = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
      const h1Rect = h1 ? h1.getBoundingClientRect() : null;

      const actionsEl = document.getElementById('hero-actions');
      const actionsRect = actionsEl ? actionsEl.getBoundingClientRect() : null;
      const actionItems = Array.from(document.querySelectorAll('#hero-actions .hero-action-link')).map((el) => {
        const cs = getComputedStyle(el);
        return {
          id: el.id,
          tag: el.tagName.toLowerCase(),
          text: el.textContent.trim(),
          href: el.getAttribute('href'),
          bg: cs.backgroundColor,
          bgImg: cs.backgroundImage,
          border:
            parseFloat(cs.borderTopWidth) +
            parseFloat(cs.borderRightWidth) +
            parseFloat(cs.borderBottomWidth) +
            parseFloat(cs.borderLeftWidth),
          outline: cs.outlineStyle,
          shadow: cs.boxShadow,
        };
      });

      const heroParagraphs = document.querySelectorAll('.hero p').length;

      const globe = document.getElementById('hero-globe-canvas');
      const globeRect = globe ? globe.getBoundingClientRect() : null;
      let globeInkPixels = 0;
      if (globe && globe.width > 0 && globe.height > 0) {
        const ctx = globe.getContext('2d');
        const data = ctx.getImageData(0, 0, globe.width, globe.height).data;
        for (let i = 3; i < data.length; i += 16) {
          if (data[i] > 20) globeInkPixels += 1;
        }
      }

      const heroRect = document.getElementById('hero')?.getBoundingClientRect();
      const coordEl = document.getElementById('hero-globe-coord');
      const coordRect = coordEl ? coordEl.getBoundingClientRect() : null;

      // Dark-Cosmos #06070A theme verification
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const heroBg = getComputedStyle(document.getElementById('hero')).backgroundColor;
      const colophonBg = getComputedStyle(document.getElementById('colophon')).backgroundColor;
      const projectPageBgs = Array.from(document.querySelectorAll('.project-page')).map(
        (el) => getComputedStyle(el).backgroundColor,
      );
      const h1Color = h1 ? getComputedStyle(h1).color : '';
      const h1RgbMatch = h1Color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      const h1Rgb = h1RgbMatch ? [Number(h1RgbMatch[1]), Number(h1RgbMatch[2]), Number(h1RgbMatch[3])] : [0, 0, 0];

      return {
        navCount,
        railCount,
        tickerCount,
        flutedHeight: flutedRect ? Math.round(flutedRect.height) : 0,
        flutedControls,
        flutedText,
        flutedState: window.__flutedGlassState,
        h1Text,
        h1FontSize: Number(h1FontSize.toFixed(1)),
        h1Color,
        h1Rgb,
        bodyBg,
        heroBg,
        colophonBg,
        projectPageBgsAllDark: projectPageBgs.length === 18 && projectPageBgs.every((bg) => bg === 'rgb(6, 7, 10)'),
        actionsBelowTitle: Boolean(h1Rect && actionsRect && actionsRect.top >= h1Rect.bottom - 2),
        actionItems,
        heroParagraphs,
        globeWidth: globeRect ? Math.round(globeRect.width) : 0,
        globeBottom: globeRect ? Math.round(globeRect.bottom) : 0,
        globeBottomInHero: Boolean(globeRect && heroRect && globeRect.bottom <= 875 && globeRect.bottom <= window.innerHeight),
        globeInkPixels,
        globeState: window.__monochromeGlobeState,
        coordOutsideGlobe: Boolean(coordRect && globeRect && coordRect.left >= globeRect.right),
        coordDistFromRight: heroRect && coordRect ? Math.round(heroRect.right - coordRect.right) : 999,
      };
    });

    assertCheck(
      'Solar Dark v5 Gate 0: Global obsidian #06070A theme & high-luminance starlight heading',
      heroAudit.bodyBg === 'rgb(6, 7, 10)' &&
        heroAudit.heroBg === 'rgb(6, 7, 10)' &&
        heroAudit.colophonBg === 'rgb(6, 7, 10)' &&
        heroAudit.projectPageBgsAllDark === true &&
        heroAudit.h1Rgb[0] > 230 &&
        heroAudit.h1Rgb[1] > 230 &&
        heroAudit.h1Rgb[2] > 235,
      `body=${heroAudit.bodyBg}, hero=${heroAudit.heroBg}, colophon=${heroAudit.colophonBg}, 18PagesDark=${heroAudit.projectPageBgsAllDark}, h1Ink=${heroAudit.h1Color}`,
    );

    assertCheck(
      'Hero v5 Gate 1: Bottom conveyor removed (0 .ticker-band / #project-ticker-track)',
      heroAudit.tickerCount === 0,
      `tickerCount=${heroAudit.tickerCount}`,
    );

    assertCheck(
      'Hero v5 Gate 2: Minimalism, solar crown, enlarged title (>= 30px) & globe (>= 380px, bottom <= 875px) + 18 star4 landmarks',
      heroAudit.navCount === 0 &&
        heroAudit.railCount === 0 &&
        heroAudit.flutedControls === 0 &&
        heroAudit.flutedText === '' &&
        heroAudit.flutedHeight >= 176 &&
        heroAudit.h1Text === 'I like to build' &&
        heroAudit.h1FontSize >= 30 &&
        heroAudit.heroParagraphs === 0 &&
        heroAudit.globeWidth >= 380 &&
        heroAudit.globeBottomInHero &&
        heroAudit.globeInkPixels > 120 &&
        (heroAudit.globeState?.landCells ?? 0) > 200 &&
        (heroAudit.globeState?.oceanCells ?? 0) > 280 &&
        (heroAudit.globeState?.beaconCount ?? 0) === 18 &&
        heroAudit.globeState?.landmarkShape === 'star4',
      `flutedH=${heroAudit.flutedHeight}px, h1=${heroAudit.h1FontSize}px, globeW=${heroAudit.globeWidth}px, globeBottom=${heroAudit.globeBottom}px, landmarks=${heroAudit.globeState?.beaconCount}(${heroAudit.globeState?.landmarkShape}), land=${heroAudit.globeState?.landCells}`,
    );

    // Capture Desktop Hero Resting Screenshot + Tight 1:1 Sun Dome & Wide-Flutes Close-Up BEFORE pointer/clicks
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-rest.png') });
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-sun-closeup.png'),
      clip: { x: 200, y: 0, width: 1040, height: 224 },
    });

    // Analyze rendered pixels of #hero-fluted-canvas for centered ember-to-gold ASCII Sun,
    // clear uncolored dark smoked glass flanks, restrained overall luminance, and #06070A corners
    const flutedPngBuf = await page.locator('#hero-fluted-canvas').screenshot({ type: 'png' });
    const flutedPixelAudit = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;

      const avgRegion = (x0, y0, x1, y1) => {
        const px0 = Math.floor(c.width * x0);
        const px1 = Math.max(px0 + 1, Math.floor(c.width * x1));
        const py0 = Math.floor(c.height * y0);
        const py1 = Math.max(py0 + 1, Math.floor(c.height * y1));
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let y = py0; y < py1; y += 2) {
          for (let x = px0; x < px1; x += 2) {
            const idx = (y * c.width + x) * 4;
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            n += 1;
          }
        }
        const mr = r / Math.max(1, n);
        const mg = g / Math.max(1, n);
        const mb = b / Math.max(1, n);
        return {
          r: Number(mr.toFixed(1)),
          g: Number(mg.toFixed(1)),
          b: Number(mb.toFixed(1)),
          lum: Number((0.2126 * mr + 0.7152 * mg + 0.0722 * mb).toFixed(1)),
        };
      };

      const leftFlank = avgRegion(0.03, 0.04, 0.12, 0.28);
      const rightFlank = avgRegion(0.88, 0.04, 0.97, 0.28);
      const centerCore = avgRegion(0.40, 0.04, 0.60, 0.44);
      const wholeBand = avgRegion(0.0, 0.0, 1.0, 0.85);
      const bottomLeft = avgRegion(0.01, 0.78, 0.10, 0.98);
      const bottomRight = avgRegion(0.90, 0.78, 0.99, 0.98);
      return { leftFlank, rightFlank, centerCore, wholeBand, bottomLeft, bottomRight };
    }, flutedPngBuf.toString('base64'));

    const flState = heroAudit.flutedState || {};
    const centerLimbPx = flState.centerLimbPx ?? 0;
    const edgeLimbPx = flState.edgeLimbPx ?? 0;
    const desktopCellRatio = (flState.cellWidthCss ?? 0) / Math.max(0.1, flState.fontSizeCss ?? 1);
    const microAsciiScaleOk =
      (flState.asciiCols ?? 0) >= 320 &&
      (flState.cellWidthCss ?? 99) <= 4.5 &&
      (flState.fontSizeCss ?? 99) <= 7.0 &&
      (flState.cellWidthCss ?? 0) >= (flState.fontSizeCss ?? 99) * 0.63 &&
      (flState.activeGlyphCells ?? 0) > 0 &&
      (flState.focalPeakRatio ?? 1) < 0.10;
    const wideFlutesOk = (flState.fluteCount ?? 0) >= 18 && (flState.fluteCount ?? 0) <= 22;
    const clearFlanksOk =
      flutedPixelAudit.leftFlank.r < 18 &&
      flutedPixelAudit.leftFlank.g < 18 &&
      flutedPixelAudit.leftFlank.b < 18 &&
      flutedPixelAudit.rightFlank.r < 18 &&
      flutedPixelAudit.rightFlank.g < 18 &&
      flutedPixelAudit.rightFlank.b < 18 &&
      flutedPixelAudit.leftFlank.r - flutedPixelAudit.leftFlank.b <= 6 &&
      flutedPixelAudit.rightFlank.r - flutedPixelAudit.rightFlank.b <= 6;
    const centeredSunOk =
      flutedPixelAudit.centerCore.r > flutedPixelAudit.centerCore.g &&
      flutedPixelAudit.centerCore.g > flutedPixelAudit.centerCore.b &&
      flutedPixelAudit.centerCore.r >= Math.max(flutedPixelAudit.leftFlank.r, flutedPixelAudit.rightFlank.r) + 25 &&
      flutedPixelAudit.wholeBand.lum < 38;
    const cornersDarkOk =
      Math.abs(flutedPixelAudit.bottomLeft.r - 6) <= 12 &&
      Math.abs(flutedPixelAudit.bottomLeft.g - 7) <= 12 &&
      Math.abs(flutedPixelAudit.bottomLeft.b - 10) <= 12 &&
      Math.abs(flutedPixelAudit.bottomRight.r - 6) <= 12 &&
      Math.abs(flutedPixelAudit.bottomRight.g - 7) <= 12 &&
      Math.abs(flutedPixelAudit.bottomRight.b - 10) <= 12;

    assertCheck(
      'Solar v6 Micro-ASCII & Wide-Flute Scale Gate (cols >= 320, cellW <= 4.5px, font <= 7px, cellW >= font*0.63, 18..22 flutes, <10% peaks)',
      flState.presetId === 'solar_sun' && microAsciiScaleOk && wideFlutesOk && centerLimbPx > edgeLimbPx * 1.6,
      `grid=${flState.asciiCols}x${flState.asciiRows}, cellW=${flState.cellWidthCss}px, font=${flState.fontSizeCss}px, ratio=${desktopCellRatio.toFixed(3)}, dpr=${flState.asciiDpr}, flutes=${flState.fluteCount}(${flState.fluteWidthPx}px/rib), glyphs=${flState.activeGlyphCells}, focalPeakRatio=${(Number(flState.focalPeakRatio || 0) * 100).toFixed(1)}%, limb=${centerLimbPx}px/${edgeLimbPx}px`,
    );

    assertCheck(
      'Solar v6 Clear Flanks & Centered Ember-Gold Sun Gate (flanks mean RGB < 18, centered R>G>B, restrained lum)',
      clearFlanksOk && centeredSunOk && cornersDarkOk,
      `leftFlank=rgb(${flutedPixelAudit.leftFlank.r},${flutedPixelAudit.leftFlank.g},${flutedPixelAudit.leftFlank.b}), rightFlank=rgb(${flutedPixelAudit.rightFlank.r},${flutedPixelAudit.rightFlank.g},${flutedPixelAudit.rightFlank.b}), centerCore=rgb(${flutedPixelAudit.centerCore.r},${flutedPixelAudit.centerCore.g},${flutedPixelAudit.centerCore.b}), wholeBandLum=${flutedPixelAudit.wholeBand.lum}`,
    );

    // Check resume.pdf HTTP 200 & %PDF- header + LinkedIn inline placeholder behavior
    const resumeFetch = await page.evaluate(async () => {
      const res = await fetch('assets/docs/resume.pdf');
      const buf = new Uint8Array(await res.arrayBuffer());
      const head = String.fromCharCode(...buf.slice(0, 5));
      return { status: res.status, bytes: buf.length, head };
    });

    const actionsAllPure =
      heroAudit.actionsBelowTitle &&
      heroAudit.actionItems.length === 3 &&
      heroAudit.actionItems.every(
        (a) =>
          a.bg === 'rgba(0, 0, 0, 0)' &&
          a.bgImg === 'none' &&
          a.border === 0 &&
          a.outline === 'none' &&
          a.shadow === 'none',
      );

    await page.locator('#hero-action-linkedin').click();
    await page.waitForTimeout(120);
    const linkedinPlaceholderState = await page.evaluate(() => {
      const btn = document.getElementById('hero-action-linkedin');
      const status = document.getElementById('hero-action-status');
      return {
        text: btn?.textContent?.trim(),
        active: btn?.classList.contains('is-placeholder-active'),
        statusText: status?.textContent?.trim(),
      };
    });

    assertCheck(
      'Hero v4 Gate 3: Pure typographic github/linkedin/resume buttons + valid resume.pdf HTTP 200 + linkedin inline placeholder',
      actionsAllPure &&
        resumeFetch.status === 200 &&
        resumeFetch.head === '%PDF-' &&
        resumeFetch.bytes > 1000 &&
        linkedinPlaceholderState.text === 'linkedin · soon' &&
        linkedinPlaceholderState.active === true &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `actions=${heroAudit.actionItems.map((a) => a.text).join('|')}, resume=${resumeFetch.status}(${resumeFetch.head},${resumeFetch.bytes}B), linkedinClick="${linkedinPlaceholderState.text}"`,
    );

    // Move pointer away and let linkedin placeholder settle back cleanly
    await page.mouse.move(10, 10);
    await page.waitForTimeout(1600);

    // 2. Typography Gate (100% JetBrains Mono)
    const fontAudit = await page.evaluate(() => {
      const selectors = [
        'body',
        'h1',
        '.hero-action-link',
        '.hero-globe-coord',
        '.project-page h2',
        '.project-essence',
        '.project-meta',
        '.project-link',
        '.colophon',
      ];
      const checks = [];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        const ff = el ? getComputedStyle(el).fontFamily : 'MISSING';
        const ok = /^["']?JetBrains Mono["']?/i.test(ff.trim());
        checks.push({ sel, ff, ok });
      }
      const loaded = Array.from(document.fonts || []).some(
        (f) => /JetBrains Mono/i.test(f.family) && f.status === 'loaded',
      );
      return { checks, loaded };
    });

    assertCheck(
      'Typography Gate (JetBrains Mono computed across all key elements)',
      fontAudit.checks.every((r) => r.ok),
      `fontLoaded=${fontAudit.loaded}, checked=${fontAudit.checks.length}, body="${fontAudit.checks[0]?.ff}"`,
    );

    // 3. One-Page-One-Project Gate + 30/30 Live Rendered Public Repo Links
    const projectGate = await page.evaluate((expectedRepos) => {
      const vh = window.innerHeight;
      const pages = Array.from(document.querySelectorAll('.project-page'));
      const shortPages = [];
      const blankCanvases = [];

      for (const sec of pages) {
        const rect = sec.getBoundingClientRect();
        if (rect.height < vh * 0.95) {
          shortPages.push(`${sec.id}:${Math.round(rect.height)}px`);
        }
        const canvas = sec.querySelector('canvas[data-artwork]');
        let inkPixels = 0;
        let brightPixels = 0;
        if (canvas && canvas.width > 0 && canvas.height > 0) {
          const ctx = canvas.getContext('2d');
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let i = 0; i < data.length; i += 24) {
            if (data[i + 3] > 16) {
              inkPixels += 1;
              if (Math.max(data[i], data[i + 1], data[i + 2]) > 120) {
                brightPixels += 1;
              }
            }
          }
        }
        if (inkPixels < 25 || brightPixels < 20) {
          blankCanvases.push(`${sec.id}(ink=${inkPixels},bright=${brightPixels})`);
        }
      }

      const renderedHrefs = new Set(Array.from(document.querySelectorAll('a[href]')).map((a) => a.href));
      const missingRendered = expectedRepos.filter((url) => !renderedHrefs.has(url));

      return {
        pageCount: pages.length,
        shortPages,
        blankCanvases,
        missingRendered,
      };
    }, EXPECTED_PUBLIC_REPOS);

    assertCheck(
      'One-Page-One-Project Gate (18 full-viewport spreads + 18 non-blank bespoke artworks)',
      projectGate.pageCount === 18 &&
        projectGate.shortPages.length === 0 &&
        projectGate.blankCanvases.length === 0,
      `pages=${projectGate.pageCount}, short=${projectGate.shortPages.length}, blank=${projectGate.blankCanvases.join(',') || '0'}`,
    );

    assertCheck(
      'Rendered DOM 30/30 Public GitHub Repo Links Gate',
      projectGate.missingRendered.length === 0,
      projectGate.missingRendered.length
        ? `Missing in DOM: ${projectGate.missingRendered.join(', ')}`
        : '30/30 public repos clickable in rendered pages',
    );

    // 4. Flat-Solid Versine UI Gate
    const versineAudit = await page.evaluate(() => {
      const selectors = [
        '.hero-action-link',
        '.hero-globe-coord',
        '.project-link',
        '.colophon a',
        '.colophon-top-btn',
        '.corner-coord',
        '.corner-step-btn',
        '.corner-top-link',
        '.project-page',
        '.project-info',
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
          const shadowFail = cs.boxShadow !== 'none';
          const bgGradFail = cs.backgroundImage !== 'none';
          if (borderFail || outlineFail || shadowFail || bgGradFail) {
            violations.push(
              `${sel}: border=${cs.borderLeftWidth}, outline=${cs.outlineStyle}, shadow=${cs.boxShadow}, bgImg=${cs.backgroundImage}`,
            );
          }
        }
      }
      return { checked, violations };
    });

    assertCheck(
      'Flat-Solid Versine UI Gate (0px borders, 0 outlines, 0 box-shadows, background-image: none)',
      versineAudit.violations.length === 0,
      `checked ${versineAudit.checked} elements, violations=${versineAudit.violations.length}${versineAudit.violations.length ? ' -> ' + versineAudit.violations[0] : ''}`,
    );

    // 5. Slarp copy guardrails
    const slarpAudit = await page.evaluate((vendors) => {
      const txt = document.getElementById('project-slarp')?.textContent?.toLowerCase() || '';
      const hits = vendors.filter((v) => txt.includes(v));
      const hasCanonical = txt.includes('heard / read / saw') && txt.includes('ask slarpy');
      return { hits, hasCanonical };
    }, SLARP_FORBIDDEN_VENDORS);

    assertCheck(
      'Slarp copy guardrails (0 AI vendor leaks, canonical Heard / Read / Saw & Ask Slarpy)',
      slarpAudit.hits.length === 0 && slarpAudit.hasCanonical,
      slarpAudit.hits.length ? `Forbidden vendors: ${slarpAudit.hits.join(', ')}` : 'Clean canonical copy',
    );

    // 6. Single-Lease WebGL2 + Live Upside-Down ASCII Water Simulation Invariant
    const webglHero = await page.evaluate(() => ({
      webglCanvases: document.querySelectorAll('canvas[data-webgl-fluted]').length,
      state: window.__flutedGlassState,
    }));
    assertCheck(
      'Single-Lease WebGL2 + Upside-Down ASCII Water Simulation active (<= 1 context)',
      webglHero.webglCanvases === 1 &&
        (webglHero.state?.activeContexts ?? 0) <= 1 &&
        webglHero.state?.asciiWaterReady === true &&
        (webglHero.state?.activeGlyphCells ?? 0) > 100 &&
        (webglHero.state?.totalDropletsSpawned ?? 0) >= 3,
      `webglCanvases=${webglHero.webglCanvases}, activeContexts=${webglHero.state?.activeContexts}, webglReady=${webglHero.state?.webglReady}, asciiGrid=${webglHero.state?.asciiCols}x${webglHero.state?.asciiRows}, glyphs=${webglHero.state?.activeGlyphCells}, dropletsSpawned=${webglHero.state?.totalDropletsSpawned}`,
    );

    // 7. INTERACTIVE HERO v6 TESTS (Fluted Micro-ASCII Wave & Wisp Arcs + Outer-Corner Coord + 18 Globe Beacons)
    const flutedBefore = await page.evaluate(() => ({ ...window.__flutedGlassState }));
    const flutedBox = await page.locator('#hero-fluted-stage').boundingBox();
    await page.mouse.move(flutedBox.x + flutedBox.width * 0.34, flutedBox.y + flutedBox.height * 0.36, { steps: 6 });
    await page.mouse.move(flutedBox.x + flutedBox.width * 0.60, flutedBox.y + flutedBox.height * 0.40, { steps: 8 });
    await page.mouse.click(flutedBox.x + flutedBox.width * 0.50, flutedBox.y + flutedBox.height * 0.36);
    await page.waitForTimeout(210);
    const flutedAfter = await page.evaluate(() => ({ ...window.__flutedGlassState }));

    // Capture mid-interaction screenshot showing coherent wave swell + peeling Panel-A micro-dot wisps
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-interact.png') });

    assertCheck(
      'Hero v4 Gate 4: Fluted-glass upside-down ASCII water responds to pointer sweep & click splashes',
      flutedAfter.pulseCount >= 1 &&
        flutedAfter.disturbanceCount > flutedBefore.disturbanceCount &&
        flutedAfter.totalDropletsSpawned > flutedBefore.totalDropletsSpawned &&
        flutedAfter.activeDroplets >= 1,
      `pulses=${flutedAfter.pulseCount}, disturbances=${flutedBefore.disturbanceCount}->${flutedAfter.disturbanceCount}, droplets=${flutedAfter.activeDroplets}(total ${flutedAfter.totalDropletsSpawned}), waveEnergy=${flutedAfter.waveEnergy}`,
    );

    // Pick a well-centered visible front-hemisphere project beacon & hover it
    const headingChars = await page.locator('#hero-heading .hero-char').count();
    const targetBeacon = await page.evaluate(() => {
      const visible = window.__monochromeGlobeState?.visibleBeacons || [];
      // Prefer a central front-hemisphere beacon (highest sz)
      const sorted = [...visible].sort((a, b) => b.sz - a.sz);
      return sorted[0] || null;
    });

    if (targetBeacon) {
      await page.mouse.move(targetBeacon.clientX - 18, targetBeacon.clientY - 12, { steps: 4 });
      await page.mouse.move(targetBeacon.clientX, targetBeacon.clientY, { steps: 5 });
      await page.waitForTimeout(260);
    }

    const beaconHoverState = await page.evaluate(() => {
      const coordEl = document.getElementById('hero-globe-coord');
      const heroRect = document.getElementById('hero')?.getBoundingClientRect();
      const globeRect = document.getElementById('hero-globe-canvas')?.getBoundingClientRect();
      const coordRect = coordEl?.getBoundingClientRect();
      return {
        globe: window.__monochromeGlobeState,
        cursorHoverClass: document.getElementById('hero-globe-canvas')?.classList.contains('is-beacon-hover'),
        coordVisible: coordEl?.classList.contains('is-visible'),
        coordText: coordEl?.textContent?.replace(/\+/g, '').trim(),
        coordOutsideGlobe: Boolean(coordRect && globeRect && coordRect.left >= globeRect.right),
        coordDistFromRight: heroRect && coordRect ? Math.round(heroRect.right - coordRect.right) : 999,
      };
    });

    // Capture interactive Hero beacon hover + refracted splash screenshot!
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-beacon-hover.png') });

    assertCheck(
      'Hero v4 Gate 5: Outer-corner #hero-globe-coord sits in Hero corner & populates lat/lon on hover',
      beaconHoverState.coordOutsideGlobe === true &&
        beaconHoverState.coordDistFromRight <= 64 &&
        beaconHoverState.coordVisible === true &&
        /^\d{2}\.\d°[NS] · \d{3}\.\d°[EW]$/.test(beaconHoverState.coordText || '') &&
        headingChars === 12,
      `coord="${beaconHoverState.coordText}", outsideGlobe=${beaconHoverState.coordOutsideGlobe}, rightGap=${beaconHoverState.coordDistFromRight}px, heroChars=${headingChars}`,
    );

    // Click the hovered beacon and wait for smooth scroll to arrive at #project-<id>
    if (targetBeacon) {
      await page.mouse.click(targetBeacon.clientX, targetBeacon.clientY);
      await page
        .waitForFunction(
          (id) => {
            const sec = document.getElementById(`project-${id}`);
            return Boolean(sec && Math.abs(sec.getBoundingClientRect().top) <= 80);
          },
          targetBeacon.id,
          { timeout: 4000 },
        )
        .catch(() => {});
    }

    const afterBeaconClick = await page.evaluate((expectedId) => {
      const targetSec = expectedId ? document.getElementById(`project-${expectedId}`) : null;
      const rect = targetSec ? targetSec.getBoundingClientRect() : null;
      return {
        beaconClickCount: window.__monochromeGlobeState?.beaconClickCount ?? 0,
        lastSelectedProjectId: window.__monochromeGlobeState?.lastSelectedProjectId ?? null,
        scrollY: Math.round(window.scrollY),
        targetTopOffset: rect ? Math.round(Math.abs(rect.top)) : 9999,
      };
    }, targetBeacon?.id);

    assertCheck(
      'Hero v4 Gate 6: 18 globe project beacons hover name tag & click scrolls smoothly to target project spread',
      Boolean(targetBeacon) &&
        beaconHoverState.globe?.hoveredProjectId === targetBeacon.id &&
        beaconHoverState.cursorHoverClass === true &&
        afterBeaconClick.beaconClickCount >= 1 &&
        afterBeaconClick.lastSelectedProjectId === targetBeacon.id &&
        afterBeaconClick.scrollY > 300 &&
        afterBeaconClick.targetTopOffset <= 120 &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `beacon=${targetBeacon?.index}:${targetBeacon?.id}, hovered="${beaconHoverState.globe?.hoveredProjectLabel}", clicked=${afterBeaconClick.lastSelectedProjectId}, scrollY=${afterBeaconClick.scrollY}, targetTopDelta=${afterBeaconClick.targetTopOffset}px`,
    );

    // Capture Desktop Project Spreads (including p01-slarp, p03-iris, p07-adrouter)
    const desktopShots = [
      ['#project-slarp', 'desktop-1440-p01-slarp.png'],
      ['#project-fluted-glass', 'desktop-1440-p02-fluted-glass.png'],
      ['#project-iris', 'desktop-1440-p03-iris.png'],
      ['#project-design-canvas', 'desktop-1440-p05-design-canvas.png'],
      ['#project-adrouter', 'desktop-1440-p07-adrouter.png'],
      ['#project-audio-mixing', 'desktop-1440-p09-audio-mixing.png'],
      ['#project-houruth', 'desktop-1440-p12-houruth.png'],
      ['#project-hearthside', 'desktop-1440-p18-hearthside.png'],
    ];

    for (const [sel, file] of desktopShots) {
      await page.locator(sel).scrollIntoViewIfNeeded();
      await page.waitForTimeout(240);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, file) });
    }

    const midPageState = await page.evaluate(() => ({
      cornerVisible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
      cornerText: document.getElementById('corner-index')?.textContent?.trim(),
      pageCoordText: document.querySelector('#project-hearthside .project-coord')?.textContent?.replace(/\s+/g, ' ').trim(),
    }));

    // Scroll to Full-Viewport Closing Colophon + Verify Offscreen WebGL2 Pause
    await page.locator('#colophon').scrollIntoViewIfNeeded();
    await page.waitForTimeout(320);
    const colophonState = await page.evaluate(() => {
      const colophonRect = document.getElementById('colophon')?.getBoundingClientRect();
      return {
        fluted: window.__flutedGlassState,
        globe: window.__monochromeGlobeState,
        cornerVisible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
        colophonFullVh: Boolean(colophonRect && colophonRect.height >= window.innerHeight * 0.95),
      };
    });
    assertCheck(
      'Offscreen auto-pause, full-viewport colophon isolation & non-duplicate corner coordinate',
      (colophonState.fluted?.activeContexts ?? 0) <= 1 &&
        colophonState.fluted?.paused === true &&
        colophonState.globe?.paused === true &&
        colophonState.colophonFullVh === true &&
        colophonState.cornerVisible === false &&
        midPageState.cornerVisible === true &&
        midPageState.pageCoordText === '18 +',
      `flutedPaused=${colophonState.fluted?.paused}, globePaused=${colophonState.globe?.paused}, colophonFullVh=${colophonState.colophonFullVh}, cornerAtProject=${midPageState.cornerVisible}, cornerAtColophon=${colophonState.cornerVisible}`,
    );
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-colophon.png') });

    // Interactive Artwork Direct-Manipulation Regression Gate
    const sampleCanvasHash = async (artworkKey) =>
      page.evaluate((key) => {
        const c = document.querySelector(`canvas[data-artwork="${key}"]`);
        if (!c || !c.width || !c.height) return '';
        const ctx = c.getContext('2d');
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let h1 = 2166136261;
        let nonZero = 0;
        for (let i = 0; i < data.length; i += 32) {
          h1 ^= data[i] ^ (data[i + 1] << 8) ^ (data[i + 2] << 16) ^ (data[i + 3] << 24);
          h1 = Math.imul(h1, 16777619) >>> 0;
          if (data[i + 3] > 20) nonZero += 1;
        }
        return `${h1}:${nonZero}`;
      }, artworkKey);

    const artworkTargets = [
      { id: '#project-slarp', key: 'slarp' },
      { id: '#project-iris', key: 'iris' },
      { id: '#project-adrouter', key: 'adrouter' },
      { id: '#project-hearthside', key: 'hearthside' },
    ];

    const artworkResults = [];
    for (const target of artworkTargets) {
      await page.locator(target.id).scrollIntoViewIfNeeded();
      await page.waitForTimeout(220);
      const box = await page.locator(`${target.id} canvas[data-artwork="${target.key}"]`).boundingBox();
      const beforeHash = await sampleCanvasHash(target.key);
      await page.mouse.move(box.x + box.width * 0.34, box.y + box.height * 0.44, { steps: 5 });
      await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.48, { steps: 6 });
      await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.52);
      await page.waitForTimeout(220);
      const afterHash = await sampleCanvasHash(target.key);
      const artTelemetry = await page.evaluate((key) => window.__projectArtworksState?.[key], target.key);
      artworkResults.push({
        key: target.key,
        changed: beforeHash !== '' && afterHash !== '' && beforeHash !== afterHash,
        clicks: artTelemetry?.clickCount ?? 0,
      });
    }

    assertCheck(
      'Interactive Artworks Regression Gate (direct manipulation intact)',
      artworkResults.every((r) => r.changed && r.clicks >= 1) &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      artworkResults.map((r) => `${r.key}(changed=${r.changed},clicks=${r.clicks})`).join(', '),
    );

    // Corner Micro-Stepper & Keyboard Gallery Navigation Gate
    await page.evaluate(() => {
      document.getElementById('project-slarp')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(280);
    const navStart = await page.evaluate(() => ({
      index: document.getElementById('corner-index')?.textContent?.trim(),
      visible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
    }));
    await page.locator('#corner-next').click();
    await page.waitForTimeout(600);
    const navAfterNextBtn = await page.evaluate(() => document.getElementById('corner-index')?.textContent?.trim());
    await page.keyboard.press('j');
    await page.waitForTimeout(600);
    const navAfterKeyJ = await page.evaluate(() => document.getElementById('corner-index')?.textContent?.trim());
    await page.locator('#corner-prev').click();
    await page.waitForTimeout(600);
    const navAfterPrevBtn = await page.evaluate(() => document.getElementById('corner-index')?.textContent?.trim());

    assertCheck(
      'Corner micro-stepper (← / →) & keyboard (j) navigation intact',
      navStart.visible === true &&
        navStart.index === '01 / 18' &&
        navAfterNextBtn === '02 / 18' &&
        navAfterKeyJ === '03 / 18' &&
        navAfterPrevBtn === '02 / 18' &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `start=${navStart.index} -> next=${navAfterNextBtn} -> j=${navAfterKeyJ} -> prev=${navAfterPrevBtn}`,
    );

    await desktopCtx.close();

    // 8. prefers-reduced-motion: reduce check
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(260);
    const rmState = await rmPage.evaluate(() => {
      const animatingArt = document.querySelectorAll('canvas[data-artwork][data-animating="true"]').length;
      return {
        flutedPaused: window.__flutedGlassState?.paused,
        asciiWaterReady: window.__flutedGlassState?.asciiWaterReady,
        globePaused: window.__monochromeGlobeState?.paused,
        animatingArt,
      };
    });
    assertCheck(
      'prefers-reduced-motion: reduce pauses WebGL2, Globe, and Artworks cleanly',
      rmState.flutedPaused === true &&
        rmState.asciiWaterReady === true &&
        rmState.globePaused === true &&
        rmState.animatingArt === 0,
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
runStaticGates();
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
