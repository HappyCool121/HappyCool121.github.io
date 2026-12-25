#!/usr/bin/env node
/**
 * Automated & Visual QA Verification Suite for HappyCool121.github.io
 *
 * Verifies:
 *  1. Privacy Gate (0 leaks of blocklisted private repo names via SHA-256 token scan,
 *     0 private org opencode links while allowing public HappyCool121/adrouter-opencode,
 *     0 personal emails, 0 local home paths, 0 Slarp forbidden AI vendor mentions).
 *  2. 30/30 Public Repository Completeness Gate (all 28 HappyCool121 public repos
 *     excluding HappyCool121.github.io + both public adrouter org repos linked).
 *  3. Flat-Solid Versine UI Gate (0px borders, no left accent bars, no outlines,
 *     background-image: none on pills, tabs, cards, zone tags, and lineage nodes).
 *  4. Zero console errors, zero page errors, zero HTTP >= 400 responses, zero broken
 *     images, zero dead "#" links, and 0px horizontal overflow across 1440/1024/768/390/320.
 *  5. Single-Lease WebGL2 Invariant (<= 1 active WebGL2 context, offscreen pause,
 *     prefers-reduced-motion pause, plus 2D IMARI cherry-blossom & AdRouter ASCII canvases).
 *  6. Interactive flows (fluted presets, geometry toggle, Workshop Map centered fit scale
 *     and node inspection, Project Index pill filter + search, Slarp tabs, Canvas SVG forks,
 *     MUR toggle, AdRouter toggle).
 *  7. Visual QA PNG screenshots saved to an untracked output directory.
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
  // Private org slug forbidden while public HappyCool121/adrouter-opencode is allowed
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

    // Blocklist slug token scan across every identifier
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

  // Verify 30/30 public repo completeness inside assets/data/projects.js
  const projectsSrc = fs.readFileSync(path.join(ROOT, 'assets', 'data', 'projects.js'), 'utf8');
  const missingPublic = EXPECTED_PUBLIC_REPOS.filter((url) => !projectsSrc.includes(url));
  assertCheck(
    `Public repo completeness: ${EXPECTED_PUBLIC_REPOS.length - missingPublic.length}/${EXPECTED_PUBLIC_REPOS.length} public repos linked in projects.js`,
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
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const deadHashes = Array.from(document.querySelectorAll('a[href="#"]')).length;
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length;
        const flutedRect = document.getElementById('hero-fluted-stage')?.getBoundingClientRect();
        const telemetryRect = document.querySelector('.telemetry-strip')?.getBoundingClientRect();
        return {
          overflowX,
          deadHashes,
          brokenImgs,
          flutedTop: flutedRect ? Math.round(flutedRect.top) : 9999,
          telemetryTop: telemetryRect ? Math.round(telemetryRect.top) : 0,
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

      if (bp.width === 390) {
        assertCheck(
          'Mobile 390x844 Hero places live Fluted Glass above domain summary cards',
          metrics.flutedTop < metrics.telemetryTop && metrics.flutedTop < 780,
          `flutedTop=${metrics.flutedTop}px, telemetryTop=${metrics.telemetryTop}px`,
        );

        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-hero.png') });
        await page.locator('#flagships article.is-reversed').scrollIntoViewIfNeeded();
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

    // Desktop 1440x900 Deep Audit & Visual QA
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // Flat-Solid Versine UI Gate
    const versineAudit = await page.evaluate(() => {
      const selectors = [
        '.versine-pill',
        '.versine-chip',
        '.project-card',
        '.flagship-card',
        '.telemetry-card',
        '.inspector-panel',
        '.lineage-node',
        '.lineage-zone-tag',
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
      `checked ${versineAudit.checked} elements, violations=${versineAudit.violations.length}`,
    );

    // Slarp copy guardrail check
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

    // Single-Lease WebGL2 + 2D Cherry-Blossom Canopy & Royal Miniature check
    const canvasAudit = await page.evaluate(() => {
      const webglCanvases = document.querySelectorAll('canvas[data-webgl-fluted]').length;
      const heroCanopy = document.getElementById('hero-ascii-canopy');
      const adrouterCanopy = document.getElementById('adrouter-ascii-canopy');
      const petalCanvas = document.getElementById('ascii-petal-canvas');
      return {
        webglCanvases,
        state: window.__flutedGlassState,
        heroCanopyOk: Boolean(heroCanopy && heroCanopy.width > 100 && heroCanopy.height > 100),
        adrouterCanopyOk: Boolean(adrouterCanopy && adrouterCanopy.width > 100 && adrouterCanopy.height > 40),
        petalCanvasOk: Boolean(petalCanvas && petalCanvas.width > 100),
      };
    });
    assertCheck(
      'Single-Lease WebGL2 (<= 1 context) & 2x DPR IMARI Cherry-Blossom / AdRouter 2D canopies',
      canvasAudit.webglCanvases === 1 &&
        (canvasAudit.state?.activeContexts ?? 0) <= 1 &&
        canvasAudit.heroCanopyOk &&
        canvasAudit.adrouterCanopyOk &&
        canvasAudit.petalCanvasOk,
      `webglCanvases=${canvasAudit.webglCanvases}, activeContexts=${canvasAudit.state?.activeContexts}, hero2D=${canvasAudit.heroCanopyOk}, adrouter2D=${canvasAudit.adrouterCanopyOk}`,
    );

    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero.png') });

    // Interactive Test A: Fluted Glass preset & geometry switch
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
    await page.click('[data-fluted-preset="cobalt_glacier"]');

    // Interactive Test B: Flagship demos (Slarp, Canvas SVG fork tree, MUR, AdRouter)
    await page.locator('#flagships').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-flagships.png') });
    await page.click('[data-slarp-mode="saw"]');
    const slarpQuote = await page.locator('#slarp-citation-meta').textContent();

    await page.locator('#flagships article.is-reversed').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.click('[data-canvas-branch="metal"]');
    await page.waitForTimeout(120);
    const canvasForkActive = await page
      .locator('#canvas-fork-svg [data-fork-target="metal"]')
      .evaluate((el) => el.classList.contains('is-active'));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-canvas-tree.png') });

    await page.locator('.dual-flagship-grid').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.click('[data-mur-platform="android"]');
    const murPlatform = await page.locator('#mur-device-frame').getAttribute('data-platform');
    await page.click('[data-adrouter-mode="off"]');
    const adrText = await page.locator('#adrouter-display-channel').textContent();
    await page.waitForTimeout(240);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-mur-adrouter.png') });

    assertCheck(
      'Interactive Flagship demos (Slarp Saw, Canvas SVG fork, MUR Android, AdRouter toggle)',
      Boolean(slarpQuote?.includes('Saw')) &&
        canvasForkActive &&
        murPlatform === 'android' &&
        Boolean(adrText?.includes('disabled')),
      `Slarp="${slarpQuote}", canvasForkActive=${canvasForkActive}, MUR="${murPlatform}"`,
    );

    // Graphics section screenshot
    await page.locator('#graphics').scrollIntoViewIfNeeded();
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-graphics.png') });

    // Interactive Test C: Spatial Workshop Map centered scale + cubic Bezier + node click
    await page.locator('#workshop-map').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const mapFitState = await page.evaluate(() => ({
      state: window.__workshopMapState,
      bezierPaths: document.querySelectorAll('#lineage-edges path.lineage-edge').length,
      zoneTags: document.querySelectorAll('#lineage-nodes .lineage-zone-tag').length,
    }));
    await page.click('[data-node-id="iris"]');
    await page.waitForTimeout(150);
    const inspectorTitle = await page.locator('[data-inspector-title]').textContent();
    assertCheck(
      'Interactive Spatial Workshop Map (centered ~75%+ desktop scale, cubic Bezier edges, inspector update)',
      inspectorTitle?.trim() === 'Iris' &&
        (mapFitState.state?.scale ?? 0) >= 0.72 &&
        mapFitState.bezierPaths > 20 &&
        mapFitState.zoneTags === 5,
      `scale=${Math.round((mapFitState.state?.scale ?? 0) * 100)}%, bezierPaths=${mapFitState.bezierPaths}, zones=${mapFitState.zoneTags}, selected="${inspectorTitle?.trim()}"`,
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

    // prefers-reduced-motion: reduce verification
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(250);
    const rmState = await rmPage.evaluate(() => ({
      paused: window.__flutedGlassState?.paused,
      petalsPaused: document.getElementById('ascii-petal-canvas')?.classList.contains('is-paused'),
      motionBtn: document.getElementById('motion-toggle-btn')?.textContent?.trim(),
    }));
    assertCheck(
      'prefers-reduced-motion: reduce pauses WebGL2 loop and cherry-blossom petals',
      rmState.paused === true && rmState.petalsPaused === true && rmState.motionBtn === 'Motion: Paused',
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
