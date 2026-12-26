#!/usr/bin/env node
/**
 * Automated & Visual QA Verification Suite for HappyCool121.github.io (minimalist-v2)
 *
 * Verifies:
 *  1. Privacy Gate: 0 leaks of blocklisted private repo slugs via SHA-256 token scan,
 *     0 private org adrouter-opencode links while allowing public HappyCool121/adrouter-opencode,
 *     0 personal emails, 0 local home paths, 0 Slarp AI vendor disclosures + canonical
 *     Heard / Read / Saw & Ask Slarpy copy.
 *  2. 30/30 Public Repository Completeness Gate: all 28 HappyCool121 public repos
 *     (excluding HappyCool121.github.io) + both public adrouter org repos linked across
 *     projects.js and rendered DOM anchors.
 *  3. Hero Minimalism Gate: 0 <nav> / navbar elements, 0 outer frame rails, 0 fluted-glass
 *     preset buttons/descriptions/sliders, <h1> text === "I like to build", Monochrome Globe
 *     renders non-blank ink pixels with land + ocean cells, and horizontal scrolling ticker
 *     links cleanly to all 18 project pages.
 *  4. Typography Gate: computed font-family across body, h1, .project-page h2, ticker links,
 *     project copy, and colophon starts with JetBrains Mono.
 *  5. One-Page-One-Project Gate: all 18 .project-page sections have height >= 0.95 * viewportHeight
 *     and each renders a non-blank bespoke ASCII/Bayer artwork canvas.
 *  6. Flat-Solid Versine UI Gate: 0px borders, 0 left accent bars, outline: none,
 *     box-shadow: none, and background-image: none on interactive links, buttons, and UI chrome.
 *  7. Zero console errors, zero page errors, zero HTTP >= 400 responses, <= 1 active WebGL2
 *     context, offscreen WebGL2 pause, prefers-reduced-motion pause, and 0px horizontal
 *     overflow across 1440x900, 1024x768, 768x1024, 390x844, and 320x568.
 *  8. Captures desktop (1440x900) and mobile (390x844) QA screenshots into an untracked folder.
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
const SCREENSHOTS_DIR =
  ssArgIdx >= 0 && args[ssArgIdx + 1]
    ? path.resolve(args[ssArgIdx + 1])
    : path.join(os.tmpdir(), 'happycool121-interactive-v3-qa');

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
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
      });
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const deadHashes = Array.from(document.querySelectorAll('a[href="#"]')).length;
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length;
        return { overflowX, deadHashes, brokenImgs };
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

      if (bp.width === 390) {
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-hero.png') });

        const mobileShots = [
          ['#project-slarp', 'mobile-390-p01-slarp.png'],
          ['#project-iris', 'mobile-390-p03-iris.png'],
          ['#project-adrouter', 'mobile-390-p07-adrouter.png'],
          ['#project-audio-mixing', 'mobile-390-p09-audio-mixing.png'],
          ['#project-houruth', 'mobile-390-p12-houruth.png'],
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

    // Desktop 1440x900 Deep Audit & Visual QA
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
    await page.waitForTimeout(450);

    // 1. Hero Minimalism Gate
    const heroAudit = await page.evaluate(() => {
      const navCount = document.querySelectorAll('nav, header').length;
      const railCount = document.querySelectorAll('.frame-rail, .page-frame').length;
      const flutedStage = document.getElementById('hero-fluted-stage');
      const flutedControls = flutedStage
        ? flutedStage.querySelectorAll('button, input, select, p, span, a, label').length
        : -1;
      const flutedText = flutedStage ? flutedStage.textContent.trim() : 'MISSING';
      const h1Text = document.querySelector('h1')?.textContent?.trim() || '';
      const heroParagraphs = document.querySelectorAll('.hero p, .hero button').length;

      // Sample globe canvas pixels to confirm non-blank monochrome ink rendering
      const globe = document.getElementById('hero-globe-canvas');
      let globeInkPixels = 0;
      if (globe && globe.width > 0 && globe.height > 0) {
        const ctx = globe.getContext('2d');
        const data = ctx.getImageData(0, 0, globe.width, globe.height).data;
        for (let i = 3; i < data.length; i += 16) {
          if (data[i] > 20) globeInkPixels += 1;
        }
      }

      // Check ticker clickable project links (non-duplicate group)
      const tickerHrefs = Array.from(
        document.querySelectorAll('#project-ticker-track .ticker-group:not([aria-hidden="true"]) a.ticker-link'),
      ).map((a) => a.getAttribute('href'));
      const uniqueTargets = new Set(tickerHrefs.filter((h) => h && h.startsWith('#project-')));
      const allTargetsExist = Array.from(uniqueTargets).every((h) => Boolean(document.querySelector(h)));

      return {
        navCount,
        railCount,
        flutedControls,
        flutedText,
        h1Text,
        heroParagraphs,
        globeInkPixels,
        globeState: window.__monochromeGlobeState,
        tickerLinkCount: uniqueTargets.size,
        allTargetsExist,
      };
    });

    assertCheck(
      'Hero Minimalism Gate (0 navbar/rails, plain fluted glass, "I like to build", non-blank globe, 18 ticker anchors)',
      heroAudit.navCount === 0 &&
        heroAudit.railCount === 0 &&
        heroAudit.flutedControls === 0 &&
        heroAudit.flutedText === '' &&
        heroAudit.h1Text === 'I like to build' &&
        heroAudit.heroParagraphs === 0 &&
        heroAudit.globeInkPixels > 100 &&
        (heroAudit.globeState?.landCells ?? 0) > 150 &&
        (heroAudit.globeState?.oceanCells ?? 0) > 200 &&
        heroAudit.tickerLinkCount === 18 &&
        heroAudit.allTargetsExist,
      `nav=${heroAudit.navCount}, rails=${heroAudit.railCount}, flutedCtrls=${heroAudit.flutedControls}, h1="${heroAudit.h1Text}", globeInk=${heroAudit.globeInkPixels}, land=${heroAudit.globeState?.landCells}, ocean=${heroAudit.globeState?.oceanCells}, tickerLinks=${heroAudit.tickerLinkCount}`,
    );

    // 2. Typography Gate (100% JetBrains Mono)
    const fontAudit = await page.evaluate(() => {
      const selectors = [
        'body',
        'h1',
        '.ticker-link',
        '.project-page h2',
        '.project-essence',
        '.project-meta',
        '.project-link',
        '.colophon',
      ];
      const results = [];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        const ff = el ? getComputedStyle(el).fontFamily : 'MISSING';
        const ok = /^["']?JetBrains Mono["']?/i.test(ff.trim());
        results.push({ sel, ff, ok });
      }
      const loaded = Array.from(document.fonts || []).some(
        (f) => /JetBrains Mono/i.test(f.family) && f.status === 'loaded',
      );
      return { results, loaded };
    });

    assertCheck(
      'Typography Gate (JetBrains Mono computed across all key elements)',
      fontAudit.results.every((r) => r.ok),
      `fontLoaded=${fontAudit.loaded}, checked=${fontAudit.results.length}, body="${fontAudit.results[0]?.ff}"`,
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
        if (canvas && canvas.width > 0 && canvas.height > 0) {
          const ctx = canvas.getContext('2d');
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let i = 3; i < data.length; i += 24) {
            if (data[i] > 16) inkPixels += 1;
          }
        }
        if (inkPixels < 25) {
          blankCanvases.push(`${sec.id}(ink=${inkPixels})`);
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
        '.ticker-link',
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

    // 6. Single-Lease WebGL2 Invariant
    const webglHero = await page.evaluate(() => ({
      webglCanvases: document.querySelectorAll('canvas[data-webgl-fluted]').length,
      state: window.__flutedGlassState,
    }));
    assertCheck(
      'Single-Lease WebGL2 active in Hero (<= 1 context)',
      webglHero.webglCanvases === 1 && (webglHero.state?.activeContexts ?? 0) <= 1,
      `webglCanvases=${webglHero.webglCanvases}, activeContexts=${webglHero.state?.activeContexts}, webglReady=${webglHero.state?.webglReady}`,
    );

    // Capture Desktop Hero screenshot
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero.png') });

    // Capture Desktop Project Spreads (8 diverse spreads including all 6 required)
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
      await page.waitForTimeout(260);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, file) });
    }

    // Verify corner coordinate visible on project spread & single non-duplicate page index
    const midPageState = await page.evaluate(() => ({
      cornerVisible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
      cornerText: document.getElementById('corner-index')?.textContent?.trim(),
      pageCoordText: document.querySelector('#project-hearthside .project-coord')?.textContent?.replace(/\s+/g, ' ').trim(),
    }));

    // Scroll to Full-Viewport Closing Colophon + Verify Offscreen WebGL2 Pause & Corner Coordinate Hidden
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
      `flutedPaused=${colophonState.fluted?.paused}, globePaused=${colophonState.globe?.paused}, colophonFullVh=${colophonState.colophonFullVh}, cornerAtProject=${midPageState.cornerVisible}, cornerAtColophon=${colophonState.cornerVisible}, pageCoord="${midPageState.pageCoordText}"`,
    );
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-colophon.png') });

    // =========================================================================
    // 7. INTERACTIVE DIRECT-MANIPULATION GATES + MID-INTERACTION QA CAPTURES
    // =========================================================================
    // Scroll cleanly back to Hero top before running interactive Hero checks
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(320);

    // 7a. Fluted Glass Pointer/Click + Globe Spherical Shockwave + Transient Coordinate Test
    const flutedBox = await page.locator('#hero-fluted-stage').boundingBox();
    await page.mouse.move(flutedBox.x + flutedBox.width * 0.35, flutedBox.y + flutedBox.height * 0.48, { steps: 6 });
    await page.mouse.move(flutedBox.x + flutedBox.width * 0.62, flutedBox.y + flutedBox.height * 0.48, { steps: 6 });
    await page.mouse.click(flutedBox.x + flutedBox.width * 0.52, flutedBox.y + flutedBox.height * 0.50);
    await page.waitForTimeout(160);

    const flutedInteract = await page.evaluate(() => ({ ...window.__flutedGlassState }));

    // Trigger tactile hero glyph micro-response briefly on 'b' and let it settle back
    const headingChars = await page.locator('#hero-heading .hero-char').count();
    const globeBox = await page.locator('#hero-globe-canvas').boundingBox();
    const gx = globeBox.x + globeBox.width * 0.52;
    const gy = globeBox.y + globeBox.height * 0.48;
    await page.mouse.move(gx - 22, gy - 10, { steps: 5 });
    await page.mouse.move(gx, gy, { steps: 4 });
    await page.mouse.click(gx, gy);
    await page.waitForTimeout(260);

    const globeInteract = await page.evaluate(() => ({ ...window.__monochromeGlobeState }));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-interactive-globe-shockwave.png') });

    assertCheck(
      'Interactive Gate 1: Fluted glass ripple & Globe spherical shockwave + transient lat/lon readout',
      flutedInteract.pulseCount >= 1 &&
        headingChars === 12 &&
        globeInteract.totalShockwaves >= 1 &&
        globeInteract.activeShockwaves >= 1 &&
        globeInteract.coordAlpha > 0.2 &&
        /^\d{2}\.\d°[NS] · \d{3}\.\d°[EW]$/.test(globeInteract.coordText) &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `flutedPulses=${flutedInteract.pulseCount}, heroChars=${headingChars}, globeWaves=${globeInteract.activeShockwaves}/${globeInteract.totalShockwaves}, coord="${globeInteract.coordText}"(a=${globeInteract.coordAlpha})`,
    );

    // 7b. Physics Ticker Drag-Scrub Test (shifts offset without triggering anchor scroll)
    const tickerBox = await page.locator('.ticker-viewport').boundingBox();
    const beforeTicker = await page.evaluate(() => ({
      offset: window.__tickerState?.offset ?? 0,
      scrollY: window.scrollY,
      scrubs: window.__tickerState?.dragScrubCount ?? 0,
    }));
    const ty = tickerBox.y + tickerBox.height * 0.5;
    await page.mouse.move(tickerBox.x + tickerBox.width * 0.62, ty);
    await page.mouse.down();
    await page.mouse.move(tickerBox.x + tickerBox.width * 0.44, ty, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(180);

    const afterTicker = await page.evaluate(() => ({
      offset: window.__tickerState?.offset ?? 0,
      scrollY: window.scrollY,
      scrubs: window.__tickerState?.dragScrubCount ?? 0,
    }));

    assertCheck(
      'Interactive Gate 2: Physics ticker drag-scrub shifts offset without premature navigation',
      afterTicker.scrubs > beforeTicker.scrubs &&
        Math.abs(afterTicker.offset - beforeTicker.offset) > 30 &&
        afterTicker.scrollY < 40 &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `offset ${beforeTicker.offset} -> ${afterTicker.offset}, scrubs=${afterTicker.scrubs}, scrollY=${afterTicker.scrollY}`,
    );

    // 7c. Artwork Direct-Manipulation Tests + Mid-Interaction QA Captures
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
      { id: '#project-slarp', key: 'slarp', mode: 'sweep-click', shot: null },
      { id: '#project-iris', key: 'iris', mode: 'iris-photons', shot: 'desktop-1440-interactive-p03-iris.png' },
      { id: '#project-canvas', key: 'canvas', mode: 'double-click', shot: null },
      { id: '#project-design-canvas', key: 'design-canvas', mode: 'drop-pins', shot: 'desktop-1440-interactive-p05-design-canvas.png' },
      { id: '#project-adrouter', key: 'adrouter', mode: 'wind-gust', shot: 'desktop-1440-interactive-p07-adrouter.png' },
      { id: '#project-hearthside', key: 'hearthside', mode: 'star-ripples', shot: 'desktop-1440-interactive-p18-hearthside.png' },
    ];

    const artworkResults = [];
    for (const target of artworkTargets) {
      await page.locator(target.id).scrollIntoViewIfNeeded();
      await page.waitForTimeout(220);
      const box = await page.locator(`${target.id} canvas[data-artwork="${target.key}"]`).boundingBox();
      const beforeHash = await sampleCanvasHash(target.key);

      if (target.mode === 'iris-photons') {
        await page.mouse.move(box.x + box.width * 0.28, box.y + box.height * 0.34, { steps: 6 });
        await page.mouse.click(box.x + box.width * 0.74, box.y + box.height * 0.32);
        await page.mouse.move(box.x + box.width * 0.26, box.y + box.height * 0.36, { steps: 6 });
        await page.waitForTimeout(260);
      } else if (target.mode === 'drop-pins') {
        await page.mouse.click(box.x + box.width * 0.28, box.y + box.height * 0.62);
        await page.waitForTimeout(90);
        await page.mouse.click(box.x + box.width * 0.68, box.y + box.height * 0.44);
        await page.mouse.move(box.x + box.width * 0.56, box.y + box.height * 0.56, { steps: 6 });
        await page.waitForTimeout(180);
      } else if (target.mode === 'wind-gust') {
        await page.mouse.move(box.x + box.width * 0.66, box.y + box.height * 0.40, { steps: 4 });
        await page.mouse.move(box.x + box.width * 0.44, box.y + box.height * 0.36, { steps: 10 });
        await page.mouse.click(box.x + box.width * 0.56, box.y + box.height * 0.44);
        await page.mouse.move(box.x + box.width * 0.34, box.y + box.height * 0.38, { steps: 8 });
        await page.waitForTimeout(240);
      } else if (target.mode === 'star-ripples') {
        await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.28, { steps: 6 });
        await page.mouse.click(box.x + box.width * 0.44, box.y + box.height * 0.74);
        await page.waitForTimeout(120);
        await page.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.80);
        await page.mouse.move(box.x + box.width * 0.36, box.y + box.height * 0.26, { steps: 6 });
        await page.waitForTimeout(220);
      } else if (target.mode === 'double-click') {
        await page.mouse.click(box.x + box.width * 0.78, box.y + box.height * 0.30);
        await page.waitForTimeout(100);
        await page.mouse.click(box.x + box.width * 0.82, box.y + box.height * 0.68);
        await page.waitForTimeout(180);
      } else {
        await page.mouse.move(box.x + box.width * 0.22, box.y + box.height * 0.52, { steps: 5 });
        await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.48, { steps: 6 });
        await page.mouse.click(box.x + box.width * 0.30, box.y + box.height * 0.52);
        await page.waitForTimeout(200);
      }

      const afterHash = await sampleCanvasHash(target.key);
      const artTelemetry = await page.evaluate((key) => window.__projectArtworksState?.[key], target.key);
      if (target.shot) {
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, target.shot) });
      }
      artworkResults.push({
        key: target.key,
        changed: beforeHash !== '' && afterHash !== '' && beforeHash !== afterHash,
        clicks: artTelemetry?.clickCount ?? 0,
      });
    }

    assertCheck(
      'Interactive Gate 3: Project artworks respond directly to pointermove & click with pixel/state updates',
      artworkResults.every((r) => r.changed && r.clicks >= 1) &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      artworkResults.map((r) => `${r.key}(changed=${r.changed},clicks=${r.clicks})`).join(', '),
    );

    // 7d. Corner Micro-Stepper & Keyboard Gallery Navigation Test
    await page.evaluate(() => {
      document.getElementById('project-slarp')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(300);
    const navStart = await page.evaluate(() => ({
      index: document.getElementById('corner-index')?.textContent?.trim(),
      visible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
    }));

    await page.locator('#corner-next').click();
    await page.waitForTimeout(650);
    const navAfterNextBtn = await page.evaluate(() => ({
      index: document.getElementById('corner-index')?.textContent?.trim(),
    }));

    await page.keyboard.press('j');
    await page.waitForTimeout(650);
    const navAfterKeyJ = await page.evaluate(() => ({
      index: document.getElementById('corner-index')?.textContent?.trim(),
    }));

    await page.locator('#corner-prev').click();
    await page.waitForTimeout(650);
    const navAfterPrevBtn = await page.evaluate(() => ({
      index: document.getElementById('corner-index')?.textContent?.trim(),
    }));

    assertCheck(
      'Interactive Gate 4: Corner micro-stepper (← / →) & keyboard (j) step cleanly across project spreads',
      navStart.visible === true &&
        navStart.index === '01 / 18' &&
        navAfterNextBtn.index === '02 / 18' &&
        navAfterKeyJ.index === '03 / 18' &&
        navAfterPrevBtn.index === '02 / 18' &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `start=${navStart.index} -> nextBtn=${navAfterNextBtn.index} -> key(j)=${navAfterKeyJ.index} -> prevBtn=${navAfterPrevBtn.index}, errors=${desktopConsoleErrors.length + desktopPageErrors.length}`,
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
      const track = document.getElementById('project-ticker-track');
      const animatingArt = document.querySelectorAll('canvas[data-artwork][data-animating="true"]').length;
      return {
        flutedPaused: window.__flutedGlassState?.paused,
        globePaused: window.__monochromeGlobeState?.paused,
        tickerPaused: window.__tickerState?.paused,
        tickerAnim: track ? getComputedStyle(track).animationName : 'missing',
        animatingArt,
      };
    });
    assertCheck(
      'prefers-reduced-motion: reduce pauses WebGL2, Globe, Ticker, and Artworks',
      rmState.flutedPaused === true &&
        rmState.globePaused === true &&
        rmState.tickerPaused === true &&
        rmState.tickerAnim === 'none' &&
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
