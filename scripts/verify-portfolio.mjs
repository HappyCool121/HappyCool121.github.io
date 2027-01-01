#!/usr/bin/env node
/**
 * Automated & Visual QA Verification Suite for HappyCool121.github.io (Solar Dark v10)
 *
 * Verifies:
 *  1. Privacy Gate: 0 leaks of blocklisted private repo slugs via SHA-256 token scan,
 *     0 private org adrouter-opencode links while allowing public HappyCool121/adrouter-opencode,
 *     0 private CranioCalib repository URLs, 0 personal emails, 0 local home paths,
 *     0 Slarp AI vendor disclosures + canonical Heard / Read / Saw & Ask Slarpy copy,
 *     and 0 GitHub Actions workflows.
 *  2. 25/25 Curated Public Repository Completeness Gate: all 23 curated HappyCool121 public
 *     repos + both public adrouter org repos linked across projects.js and rendered DOM anchors,
 *     with removed projects (canvas, houruth, mh1201, clinicpass, chat-on-steroids) absent from
 *     projects.js and rendered pages.
 *  3. Real Resume PDF & Active LinkedIn Gate:
 *     - assets/docs/resume.pdf starts with %PDF- and is > 50,000 bytes (real resume, excluded
 *       from text-file email scan).
 *     - Hero LinkedIn action upgrades cleanly to an active external link (linkedin ↗ ->
 *       https://www.linkedin.com/in/ahmadzuh001/) and also renders in the Colophon.
 *  4. Volumetric 3D Pillars of Creation Cube, Atlas & Mobile Auto-Highlight Gate:
 *     - Compact 128^3 opaque RGB24 (IHDR color_type=2, zero alpha) slice atlas
 *       (assets/img/pillars-volume.png) exists, is 2048x2048 RGB24, and <= 2.2 MB.
 *     - WebGL2 TEXTURE_3D Pillars volume loads cleanly in BOTH Chromium and WebKit (Safari engine)
 *       and renders both Hubble O III cyan-teal emission pixels and warm ember-gold-ivory rim
 *       pixels across multiple orbit angles with zero rectangular canvas seam against #06070A.
 *     - Technical 1px outer silhouette cube frame, outward tick marks, and JetBrains Mono
 *       X 1/2 / Y 1/2 / Z 1/2 coordinate labels rendered.
 *     - All 14 ✦ (star4) 3D project landmarks (including cranio-calib) individually hoverable
 *       on desktop, keyboard-accessible, and clickable to smoothly scroll to #project-<id>.
 *     - On mobile 390x844 without mouse hover, auto-highlights the front-central ✦ landmark
 *       while orbit continues (paused === false), advances across stars during orbit, and
 *       tapping the floating callout pill/star smoothly scrolls to #project-<id>.
 *  5. Solar Dark Theme & Pure Unrefracted Micro-ASCII Hero Sun Gate (v10):
 *     - Computed backgroundColor of body, #hero, all 14 .project-page, and #colophon is
 *       exact rgb(6, 7, 10) (#06070A).
 *     - Hero top Sun renders directly onto 2x DPR 2D canvas with zero fluted-glass ribs,
 *       zero meniscus arc line, seamless rgb(6, 7, 10) flanks, centered ember-to-gold
 *       micro-ASCII dome, and responsive pointer/click solar ripple disturbances.
 *  6. Typography Gate: computed font-family across key elements starts with JetBrains Mono.
 *  7. One-Page-One-Project Gate: all 14 .project-page sections have height >= 0.95 * vh,
 *     0 consecutive duplicate layout archetypes, and render luminous dark-mode artworks
 *     (including visual-first 04 Design Canvas & 3D anatomical landmarked skull 05 CranioCalib).
 *  8. Flat-Solid Versine UI Gate: 0px borders, 0 left accent bars, outline: none,
 *     box-shadow: none, and background-image: none on UI controls, links, and HUD chrome.
 *  9. Strict GPU Lifecycle & Responsive Gate: <= 1 active WebGL2 context globally (Pillars),
 *     both Hero Sun and Pillars pause via IntersectionObserver when scrolled offscreen and under
 *     prefers-reduced-motion: reduce, 0 console/page/HTTP errors, and 0px horizontal overflow
 *     across 1440x900, 1024x768, 768x1024, 390x844, and 320x568.
 * 10. Captures visual QA screenshots into /tmp/happycool121-v10-qa/.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const ssArgIdx = args.indexOf('--screenshots-dir');
const DEFAULT_SCREENSHOTS_DIR =
  process.platform === 'win32'
    ? path.join(os.tmpdir(), 'happycool121-v10-qa')
    : '/tmp/happycool121-v10-qa';
const SCREENSHOTS_DIR =
  ssArgIdx >= 0 && args[ssArgIdx + 1]
    ? path.resolve(args[ssArgIdx + 1])
    : DEFAULT_SCREENSHOTS_DIR;

// SHA-256 hashes of normalized lowercase blocklisted private repository slugs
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

// All 25 curated public repositories (23 under HappyCool121 + 2 under adrouter)
// Excluded public repositories: canvas, houruth, mh1201, clinicpass, chat-on-steroids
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
  'https://github.com/HappyCool121/design-canvas',
  'https://github.com/HappyCool121/hearthside-chat',
  'https://github.com/HappyCool121/launchpad-submission-',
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

const REMOVED_PROJECT_IDS = ['canvas', 'houruth', 'mh1201', 'clinicpass', 'chat-on-steroids'];
const EXPECTED_LINKEDIN_URL = 'https://www.linkedin.com/in/ahmadzuh001/';
const EXPECTED_HUGGINGFACE_URL = 'https://huggingface.co/HappyCool121';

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
   GATE 1: PRIVACY, 30/30 PUBLIC REPO COMPLETENESS, VOLUME ATLAS & STATIC FILES
   ========================================================================== */
function runStaticGates() {
  const files = listCandidateRepoFiles();
  const textExts = new Set(['.html', '.css', '.js', '.mjs', '.py', '.json', '.md', '.svg', '.txt', '']);
  const leaks = [];
  const orgPrivateLeaks = [];
  const privateRepoUrlLeaks = [];
  const emailLeaks = [];
  const homePathLeaks = [];
  const homeNeedle = ['/', 'U', 's', 'e', 'r', 's', '/'].join('');
  const forbiddenOrgSlug = ['adrouter', '/', 'adrouter-opencode'].join('');
  const forbiddenPrivateRepoUrl = ['github.com', '/', 'happycool121', '/', 'cranio-calib'].join('');

  const workflowsDir = path.join(ROOT, '.github', 'workflows');
  assertCheck(
    'No GitHub Actions workflows committed',
    !fs.existsSync(workflowsDir),
    fs.existsSync(workflowsDir) ? 'Found .github/workflows!' : 'Static root branch deploy ready',
  );

  const resumePath = path.join(ROOT, 'assets', 'docs', 'resume.pdf');
  const resumeExists = fs.existsSync(resumePath);
  const resumeBytes = resumeExists ? fs.statSync(resumePath).size : 0;
  const resumeOk =
    resumeExists &&
    resumeBytes > 50_000 &&
    fs.readFileSync(resumePath).subarray(0, 5).toString('ascii') === '%PDF-';

  const atlasPath = path.join(ROOT, 'assets', 'img', 'pillars-volume.png');
  const atlasExists = fs.existsSync(atlasPath);
  const atlasBytes = atlasExists ? fs.statSync(atlasPath).size : 0;
  const atlasMb = atlasBytes / (1024 * 1024);

  let atlasSigOk = false;
  let atlasWidth = 0;
  let atlasHeight = 0;
  let atlasBitDepth = 0;
  let atlasColorType = -1;
  if (atlasExists && atlasBytes >= 29) {
    const hdr = fs.readFileSync(atlasPath).subarray(0, 29);
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    atlasSigOk =
      hdr.subarray(0, 8).equals(pngSig) &&
      hdr.subarray(12, 16).toString('ascii') === 'IHDR';
    if (atlasSigOk) {
      atlasWidth = hdr.readUInt32BE(16);
      atlasHeight = hdr.readUInt32BE(20);
      atlasBitDepth = hdr[24];
      atlasColorType = hdr[25];
    }
  }

  assertCheck(
    'Static root files, real resume.pdf (> 50 KB) & 3D Pillars volume atlas exist (<= 2.2 MB)',
    fs.existsSync(path.join(ROOT, 'index.html')) &&
      fs.existsSync(path.join(ROOT, '.nojekyll')) &&
      fs.existsSync(path.join(ROOT, 'assets', 'img', 'og-card.png')) &&
      fs.existsSync(path.join(ROOT, 'scripts', 'generate-pillars-volume.py')) &&
      resumeOk &&
      atlasExists &&
      atlasBytes > 100_000 &&
      atlasMb <= 2.2,
    `resumeValidPdf=${resumeOk}(${resumeBytes.toLocaleString()}B), atlas=${atlasMb.toFixed(2)}MB (${atlasBytes.toLocaleString()}B)`,
  );

  assertCheck(
    '3D Pillars volume atlas is opaque RGB24 PNG (IHDR color_type=2, 2048x2048, <= 2.2 MB)',
    atlasSigOk &&
      atlasWidth === 2048 &&
      atlasHeight === 2048 &&
      atlasBitDepth === 8 &&
      atlasColorType === 2 &&
      atlasMb <= 2.2,
    `sigOk=${atlasSigOk}, dims=${atlasWidth}x${atlasHeight}, bitDepth=${atlasBitDepth}, colorType=${atlasColorType}, size=${atlasMb.toFixed(2)}MB`,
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

    if (lowerText.includes(forbiddenPrivateRepoUrl)) {
      privateRepoUrlLeaks.push(`${rel}: ${forbiddenPrivateRepoUrl}`);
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
  assertCheck(
    'Privacy gate: 0 private CranioCalib GitHub URL leaks',
    privateRepoUrlLeaks.length === 0,
    privateRepoUrlLeaks.join('; '),
  );
  assertCheck('Privacy gate: 0 personal email leaks', emailLeaks.length === 0, emailLeaks.join('; '));
  assertCheck('Privacy gate: 0 local filesystem home paths', homePathLeaks.length === 0, homePathLeaks.join('; '));

  const projectsSrc = fs.readFileSync(path.join(ROOT, 'assets', 'data', 'projects.js'), 'utf8');
  const missingPublic = EXPECTED_PUBLIC_REPOS.filter((url) => !projectsSrc.includes(url));
  const hasRemovedInProjects = REMOVED_PROJECT_IDS.filter((id) => projectsSrc.includes(`'${id}'`) || projectsSrc.includes(`"${id}"`));
  assertCheck(
    `Public repo completeness: ${EXPECTED_PUBLIC_REPOS.length - missingPublic.length}/${EXPECTED_PUBLIC_REPOS.length} curated public repos in projects.js (chat-on-steroids absent)`,
    missingPublic.length === 0 && hasRemovedInProjects.length === 0,
    missingPublic.length
      ? `Missing: ${missingPublic.join(', ')}`
      : hasRemovedInProjects.length
        ? `Lingering removed IDs in projects.js: ${hasRemovedInProjects.join(', ')}`
        : 'All 23 curated HappyCool121 + 2 adrouter public repos linked; chat-on-steroids removed',
  );

  // Verify simplified Design Canvas artwork has zero legacy verbose sidebar/dimension strings
  const artworksSrc = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'project-artworks.js'), 'utf8');
  const dcMatch = artworksSrc.match(/function drawDesignCanvasArt\([\s\S]*?\n\}\n/);
  const dcBody = dcMatch ? dcMatch[0] : '';
  const forbiddenDcStrings = ['focus_session', '1440×900', '390×844', 'inspect_node', 'mcp·agent', 'Δx', 'Δy'];
  const dcHits = forbiddenDcStrings.filter((tok) => dcBody.includes(tok));
  assertCheck(
    'Design Canvas visual-first budget (0 verbose descriptions, sidebar logs, or dimension labels)',
    dcBody.length > 200 && dcHits.length === 0 && !artworksSrc.includes('drawChatOnSteroids'),
    dcHits.length ? `Forbidden text found: ${dcHits.join(', ')}` : 'Clean visual-first canvas; drawChatOnSteroids deleted',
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
   PIXEL ANALYSIS HELPER FOR PILLARS VOLUMETRIC CUBE
   ========================================================================== */
async function analyzePillarsPixels(page, pngBuffer) {
  return page.evaluate(async (b64) => {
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

    let cyanPixels = 0;
    let emberGoldPixels = 0;
    let darkDustPixels = 0;
    let brightCorePixels = 0;
    let totalSampled = 0;

    // Sample interior region for volumetric nebula colors
    const x0 = Math.floor(c.width * 0.14);
    const x1 = Math.floor(c.width * 0.86);
    const y0 = Math.floor(c.height * 0.14);
    const y1 = Math.floor(c.height * 0.86);
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const idx = (y * c.width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        totalSampled += 1;
        if (b > r + 18 && b > 52 && g > 38) {
          cyanPixels += 1;
        }
        if (r > b + 20 && r > 70 && g > 35) {
          emberGoldPixels += 1;
        }
        if (r > 180 && g > 145 && b > 100) {
          brightCorePixels += 1;
        }
        if (r >= 6 && r <= 48 && g <= 30 && b <= 24 && r > b) {
          darkDustPixels += 1;
        }
      }
    }

    // Verify outer canvas corners blend seamlessly into #06070A (rgb(6,7,10)) with zero box seam
    const corners = [
      [2, 2],
      [c.width - 3, 2],
      [2, c.height - 3],
      [c.width - 3, c.height - 3],
    ];
    let maxCornerDelta = 0;
    for (const [cx, cy] of corners) {
      const idx = (cy * c.width + cx) * 4;
      const d = Math.max(
        Math.abs(data[idx] - 6),
        Math.abs(data[idx + 1] - 7),
        Math.abs(data[idx + 2] - 10),
      );
      if (d > maxCornerDelta) maxCornerDelta = d;
    }

    return {
      width: c.width,
      height: c.height,
      totalSampled,
      cyanPixels,
      emberGoldPixels,
      darkDustPixels,
      brightCorePixels,
      maxCornerDelta,
    };
  }, pngBuffer.toString('base64'));
}

/* ==========================================================================
   PIXEL ANALYSIS HELPER FOR PURE UNREFRACTED MICRO-ASCII HERO SUN (v10)
   Verifies:
     - Left & right dark flanks + lower margin are seamless #06070A (rgb(6,7,10))
       with ZERO fluted-glass ribs, ZERO glass tint, ZERO curved meniscus arc
     - Centered dome contains rich ember-to-gold micro-ASCII glyphs
   ========================================================================== */
async function analyzeHeroSunPixels(page, pngBuffer) {
  return page.evaluate(async (b64) => {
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

    let maxFlankDelta = 0;
    let maxBottomDelta = 0;
    let emberGoldPixels = 0;

    // 1. Scan outer left (2%..11%) & right (89%..98%) flanks top-to-bottom: must be pure #06070A!
    const yStart = Math.floor(c.height * 0.04);
    const yEnd = Math.floor(c.height * 0.96);
    const flankRanges = [
      [Math.floor(c.width * 0.02), Math.floor(c.width * 0.11)],
      [Math.floor(c.width * 0.89), Math.floor(c.width * 0.98)],
    ];
    for (const [x0, x1] of flankRanges) {
      for (let y = yStart; y < yEnd; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          const idx = (y * c.width + x) * 4;
          const d = Math.max(
            Math.abs(data[idx] - 6),
            Math.abs(data[idx + 1] - 7),
            Math.abs(data[idx + 2] - 10),
          );
          if (d > maxFlankDelta) maxFlankDelta = d;
        }
      }
    }

    // 2. Scan lower band (86%..98% height across full width): zero curved meniscus arc!
    const botY0 = Math.floor(c.height * 0.86);
    const botY1 = Math.floor(c.height * 0.98);
    for (let y = botY0; y < botY1; y += 2) {
      for (let x = 4; x < c.width - 4; x += 4) {
        const idx = (y * c.width + x) * 4;
        const d = Math.max(
          Math.abs(data[idx] - 6),
          Math.abs(data[idx + 1] - 7),
          Math.abs(data[idx + 2] - 10),
        );
        if (d > maxBottomDelta) maxBottomDelta = d;
      }
    }

    // 3. Scan centered solar dome (34%..66% width, 4%..52% height) for ember-to-gold micro-ASCII glyphs
    const domX0 = Math.floor(c.width * 0.34);
    const domX1 = Math.floor(c.width * 0.66);
    const domY0 = Math.floor(c.height * 0.04);
    const domY1 = Math.floor(c.height * 0.52);
    for (let y = domY0; y < domY1; y += 2) {
      for (let x = domX0; x < domX1; x += 2) {
        const idx = (y * c.width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (r > 58 && r > g + 12 && r > b + 20) {
          emberGoldPixels += 1;
        }
      }
    }

    return {
      width: c.width,
      height: c.height,
      maxFlankDelta,
      maxBottomDelta,
      emberGoldPixels,
    };
  }, pngBuffer.toString('base64'));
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
      await page
        .waitForFunction(() => window.__pillarsNebulaState?.volumeLoaded === true, { timeout: 10000 })
        .catch(() => {});
      await page.waitForTimeout(340);

      const metrics = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const deadHashes = Array.from(document.querySelectorAll('a[href="#"]')).length;
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length;
        const heroRect = document.getElementById('hero')?.getBoundingClientRect();
        const stageRect = document.getElementById('hero-pillars-stage')?.getBoundingClientRect();
        const actionsRect = document.getElementById('hero-actions')?.getBoundingClientRect();
        return {
          overflowX,
          deadHashes,
          brokenImgs,
          heroHeight: heroRect ? Math.round(heroRect.height) : 0,
          stageWidth: stageRect ? Math.round(stageRect.width) : 0,
          stageTop: stageRect ? Math.round(stageRect.top) : 0,
          stageBottom: stageRect ? Math.round(stageRect.bottom) : 0,
          noLinkOverlap: Boolean(stageRect && actionsRect && stageRect.top >= actionsRect.bottom - 2),
          volumeLoaded: window.__pillarsNebulaState?.volumeLoaded === true,
        };
      });

      assertCheck(
        `Breakpoint ${bp.label}: 0 errors, 0px overflow, clean Pillars framing`,
        consoleErrors.length === 0 &&
          pageErrors.length === 0 &&
          badResponses.length === 0 &&
          metrics.overflowX <= 0 &&
          metrics.deadHashes === 0 &&
          metrics.brokenImgs === 0 &&
          metrics.noLinkOverlap &&
          metrics.volumeLoaded,
        `overflow=${metrics.overflowX}px, stage=${metrics.stageWidth}px(top=${metrics.stageTop},bot=${metrics.stageBottom}), noLinkOverlap=${metrics.noLinkOverlap}, volLoaded=${metrics.volumeLoaded}, consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}, httpErr=${badResponses.length}`,
      );

      if (bp.width === 390) {
        const mobileFluted = await page.evaluate(() => ({ ...window.__flutedGlassState }));
        const mobileNonOverlapOk =
          (mobileFluted.cellWidthCss ?? 0) >= (mobileFluted.fontSizeCss ?? 99) * 0.63;
        assertCheck(
          'Mobile 390x844 Pure Micro-ASCII Sun Gate (0 fluted overlay, crisp non-overlapping grid)',
          mobileFluted.flutedOverlay === false &&
            (mobileFluted.fluteCount ?? -1) === 0 &&
            (mobileFluted.activeContexts ?? -1) === 0 &&
            (mobileFluted.asciiCols ?? 0) >= 80 &&
            (mobileFluted.fontSizeCss ?? 99) <= 7.0 &&
            mobileNonOverlapOk &&
            (mobileFluted.activeGlyphCells ?? 0) > 0,
          `mode=${mobileFluted.renderMode}, flutes=${mobileFluted.fluteCount}, grid=${mobileFluted.asciiCols}x${mobileFluted.asciiRows}, glyphs=${mobileFluted.activeGlyphCells}`,
        );

        // Mobile 390x844 Pillars Auto-Highlight Gate (zero mouse hover, orbit continues!)
        await page.evaluate(() => {
          window.__pillarsNebulaCtrl?.setOrbit(Math.PI / 4, (32.4 * Math.PI) / 180);
        });
        await page.waitForTimeout(160);
        const mobileAuto0 = await page.evaluate(() => ({
          mobileAutoMode: window.__pillarsNebulaState?.mobileAutoMode,
          autoId: window.__pillarsNebulaState?.autoHighlightedProjectId,
          hoveredId: window.__pillarsNebulaState?.hoveredProjectId,
          paused: window.__pillarsNebulaState?.paused,
          yaw: window.__pillarsNebulaState?.yaw,
          pill: window.__pillarsNebulaState?.activePillClientRect,
          coordVisible: document.getElementById('hero-pillars-coord')?.classList.contains('is-visible'),
        }));

        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-hero-autohighlight.png') });

        // Confirm orbit keeps advancing automatically on mobile while auto-highlighted (paused === false)
        await page.waitForTimeout(620);
        const mobileAutoOrbiting = await page.evaluate(() => ({
          yaw: window.__pillarsNebulaState?.yaw,
          paused: window.__pillarsNebulaState?.paused,
          autoId: window.__pillarsNebulaState?.autoHighlightedProjectId,
        }));

        // Advance orbit angle and verify auto-highlight transitions naturally to another front-central star
        await page.evaluate(() => {
          window.__pillarsNebulaCtrl?.setOrbit(Math.PI / 4 + 0.72, (32.4 * Math.PI) / 180);
        });
        await page.waitForTimeout(120);
        const mobileAuto1 = await page.evaluate(() => ({
          autoId: window.__pillarsNebulaState?.autoHighlightedProjectId,
          hoveredId: window.__pillarsNebulaState?.hoveredProjectId,
          paused: window.__pillarsNebulaState?.paused,
          pill: window.__pillarsNebulaState?.activePillClientRect,
        }));

        // Tap the auto-highlighted floating callout pill and confirm smooth scroll to #project-<id>
        if (mobileAuto1.pill) {
          await page.mouse.click(mobileAuto1.pill.cx, mobileAuto1.pill.cy);
          await page
            .waitForFunction(
              (id) => {
                const sec = document.getElementById(`project-${id}`);
                return Boolean(sec && Math.abs(sec.getBoundingClientRect().top) <= 120);
              },
              mobileAuto1.autoId,
              { timeout: 4500 },
            )
            .catch(() => {});
        }
        const mobileTapAfter = await page.evaluate((expectedId) => {
          const sec = expectedId ? document.getElementById(`project-${expectedId}`) : null;
          const rect = sec ? sec.getBoundingClientRect() : null;
          return {
            beaconClickCount: window.__pillarsNebulaState?.beaconClickCount ?? 0,
            lastSelectedProjectId: window.__pillarsNebulaState?.lastSelectedProjectId ?? null,
            scrollY: Math.round(window.scrollY),
            targetTopOffset: rect ? Math.round(Math.abs(rect.top)) : 9999,
          };
        }, mobileAuto1.autoId);

        assertCheck(
          'Mobile 390x844 Pillars Auto-Highlight Gate (front-central highlight, live orbit continues, tap callout scrolls)',
          mobileAuto0.mobileAutoMode === true &&
            Boolean(mobileAuto0.autoId) &&
            mobileAuto0.hoveredId === mobileAuto0.autoId &&
            mobileAuto0.paused === false &&
            mobileAuto0.coordVisible === true &&
            Boolean(mobileAuto0.pill) &&
            mobileAutoOrbiting.paused === false &&
            (mobileAutoOrbiting.yaw ?? 0) > (mobileAuto0.yaw ?? 0) + 0.03 &&
            Boolean(mobileAuto1.autoId) &&
            mobileAuto1.autoId !== mobileAuto0.autoId &&
            mobileTapAfter.beaconClickCount >= 1 &&
            mobileTapAfter.lastSelectedProjectId === mobileAuto1.autoId &&
            mobileTapAfter.scrollY > 400 &&
            mobileTapAfter.targetTopOffset <= 120,
          `initial=${mobileAuto0.autoId}(yaw=${mobileAuto0.yaw}->${mobileAutoOrbiting.yaw},paused=${mobileAutoOrbiting.paused}), next=${mobileAuto1.autoId}, tapped=${mobileTapAfter.lastSelectedProjectId}(scrollY=${mobileTapAfter.scrollY},delta=${mobileTapAfter.targetTopOffset}px)`,
        );

        // Capture Mobile 390x844 Design Canvas & CranioCalib QA screenshots
        await page.locator('#project-design-canvas').scrollIntoViewIfNeeded();
        await page.waitForTimeout(320);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-design-canvas.png') });

        await page.locator('#project-cranio-calib').scrollIntoViewIfNeeded();
        await page.waitForTimeout(320);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'mobile-390-cranio-calib.png') });
      }

      await context.close();
    }

    // Desktop 1440x900 Deep Audit & Visual QA (2x DPR for crisp 1:1 Retina verification)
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
    await page.waitForFunction(() => window.__pillarsNebulaState?.volumeLoaded === true, { timeout: 10000 });
    await page.waitForTimeout(320);

    // Reset exact resting isometric angle right before resting QA capture so angle is canonical
    await page.evaluate(() => {
      window.__pillarsNebulaCtrl?.setOrbit(Math.PI / 4, (32.4 * Math.PI) / 180);
    });
    await page.waitForTimeout(120);

    // 1. Hero Theme, Sizing, Dual WebGL2 Context Budget & Cube Frame Gate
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
          target: el.getAttribute('target'),
          rel: el.getAttribute('rel'),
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
      const stageRect = document.getElementById('hero-pillars-stage')?.getBoundingClientRect();
      const heroRect = document.getElementById('hero')?.getBoundingClientRect();
      const coordEl = document.getElementById('hero-pillars-coord');
      const coordRect = coordEl ? coordEl.getBoundingClientRect() : null;

      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const heroBg = getComputedStyle(document.getElementById('hero')).backgroundColor;
      const colophonBg = getComputedStyle(document.getElementById('colophon')).backgroundColor;
      const projectPageBgs = Array.from(document.querySelectorAll('.project-page')).map(
        (el) => getComputedStyle(el).backgroundColor,
      );
      const h1Color = h1 ? getComputedStyle(h1).color : '';
      const h1RgbMatch = h1Color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      const h1Rgb = h1RgbMatch ? [Number(h1RgbMatch[1]), Number(h1RgbMatch[2]), Number(h1RgbMatch[3])] : [0, 0, 0];

      const webglFlutedCount = document.querySelectorAll('canvas[data-webgl-fluted]').length;
      const webglPillarsCount = document.querySelectorAll('canvas[data-webgl-pillars]').length;

      return {
        navCount,
        railCount,
        tickerCount,
        flutedHeight: flutedRect ? Math.round(flutedRect.height) : 0,
        flutedControls,
        flutedText,
        flutedState: window.__flutedGlassState,
        pillarsState: window.__pillarsNebulaState,
        webglFlutedCount,
        webglPillarsCount,
        h1Text,
        h1FontSize: Number(h1FontSize.toFixed(1)),
        h1Color,
        h1Rgb,
        bodyBg,
        heroBg,
        colophonBg,
        projectPageBgsAllDark: projectPageBgs.length === 14 && projectPageBgs.every((bg) => bg === 'rgb(6, 7, 10)'),
        actionsBelowTitle: Boolean(h1Rect && actionsRect && actionsRect.top >= h1Rect.bottom - 2),
        stageBelowActions: Boolean(actionsRect && stageRect && stageRect.top >= actionsRect.bottom - 2),
        actionItems,
        heroParagraphs,
        stageWidth: stageRect ? Math.round(stageRect.width) : 0,
        stageBottom: stageRect ? Math.round(stageRect.bottom) : 0,
        stageFitsHero: Boolean(stageRect && heroRect && stageRect.bottom <= 890 && stageRect.bottom <= window.innerHeight),
        coordOutsideStage: Boolean(coordRect && stageRect && coordRect.left >= stageRect.right - 16),
      };
    });

    assertCheck(
      'Solar Dark v8 Gate 0: Global obsidian #06070A theme & high-luminance starlight heading',
      heroAudit.bodyBg === 'rgb(6, 7, 10)' &&
        heroAudit.heroBg === 'rgb(6, 7, 10)' &&
        heroAudit.colophonBg === 'rgb(6, 7, 10)' &&
        heroAudit.projectPageBgsAllDark === true &&
        heroAudit.h1Rgb[0] > 230 &&
        heroAudit.h1Rgb[1] > 230 &&
        heroAudit.h1Rgb[2] > 235,
      `body=${heroAudit.bodyBg}, hero=${heroAudit.heroBg}, colophon=${heroAudit.colophonBg}, 14PagesDark=${heroAudit.projectPageBgsAllDark}`,
    );

    const pState = heroAudit.pillarsState || {};
    const axisLabels = pState.axisLabels || [];
    const hasXLabel = axisLabels.some((l) => /X 1\/2/.test(l));
    const hasYLabel = axisLabels.some((l) => /Y 1\/2/.test(l));
    const hasZLabel = axisLabels.some((l) => /Z 1\/2/.test(l));
    const totalActiveContexts =
      (heroAudit.flutedState?.activeContexts ?? 0) + (pState.activeContexts ?? 0);

    assertCheck(
      'Hero v8 Gate 1: Minimalism, WebGL2 TEXTURE_3D Pillars loaded, <= 2 WebGL2 contexts, cube frame & X/Y/Z 1/2 labels',
      heroAudit.navCount === 0 &&
        heroAudit.railCount === 0 &&
        heroAudit.tickerCount === 0 &&
        heroAudit.flutedControls === 0 &&
        heroAudit.flutedText === '' &&
        heroAudit.h1Text === 'I like to build' &&
        heroAudit.h1FontSize >= 30 &&
        heroAudit.heroParagraphs === 0 &&
        heroAudit.stageBelowActions &&
        heroAudit.stageWidth >= 380 &&
        heroAudit.stageFitsHero &&
        totalActiveContexts <= 2 &&
        pState.webglReady === true &&
        pState.volumeLoaded === true &&
        pState.texture3DActive === true &&
        pState.silhouetteEdgeCount === 6 &&
        hasXLabel &&
        hasYLabel &&
        hasZLabel &&
        pState.beaconCount === 14 &&
        pState.landmarkShape === 'star4',
      `stage=${heroAudit.stageWidth}px(bot=${heroAudit.stageBottom}px), contexts=${totalActiveContexts}, tex3D=${pState.texture3DActive}, edges=${pState.silhouetteEdgeCount}, labels=[${axisLabels.join(', ')}], landmarks=${pState.beaconCount}(${pState.landmarkShape})`,
    );

    // Capture Desktop Hero Resting Screenshot (1440x900) BEFORE pointer/drag interactions
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-rest.png') });

    // Analyze resting volumetric cube pixels (Hubble O III cyan + ember-gold pillars + zero canvas box seam)
    const restStageBuf = await page.locator('#hero-pillars-stage').screenshot({ type: 'png' });
    const restPixels = await analyzePillarsPixels(page, restStageBuf);

    assertCheck(
      'Hero v7 Gate 2: Resting Pillars volumetric pixels (cyan gas + ember-gold pillars + 0 square box seam)',
      restPixels.cyanPixels > 3000 &&
        restPixels.emberGoldPixels > 1200 &&
        restPixels.brightCorePixels > 180 &&
        restPixels.maxCornerDelta <= 4,
      `cyan=${restPixels.cyanPixels}, emberGold=${restPixels.emberGoldPixels}, brightCore=${restPixels.brightCorePixels}, darkDust=${restPixels.darkDustPixels}, maxCornerDelta=${restPixels.maxCornerDelta}`,
    );

    // Drag-orbit vertically downward to tilt the cube top-down (~76 deg tilt, looking down the 3 pillar caps!)
    const stageBox = await page.locator('#hero-pillars-stage').boundingBox();
    const dragStartX = stageBox.x + stageBox.width * 0.5;
    const dragStartY = stageBox.y + stageBox.height * 0.30;
    const beforeOrbit = await page.evaluate(() => ({
      yaw: window.__pillarsNebulaState?.yaw,
      tilt: window.__pillarsNebulaState?.tilt,
    }));
    await page.mouse.move(dragStartX, dragStartY);
    await page.mouse.down();
    await page.mouse.move(dragStartX + 42, dragStartY + 108, { steps: 14 });
    await page.mouse.up();
    // Move pointer clear of the cube so the tilted 3D top-down QA screenshot shows unobstructed 3 pillar caps
    await page.mouse.move(12, 12);
    await page.waitForTimeout(300);

    const tiltedOrbit = await page.evaluate(() => ({
      yaw: window.__pillarsNebulaState?.yaw,
      tilt: window.__pillarsNebulaState?.tilt,
      edges: window.__pillarsNebulaState?.silhouetteEdgeCount,
      labels: window.__pillarsNebulaState?.axisLabels,
    }));

    // Capture drag-rotated oblique/top-down angle screenshot proving true 3D volumetric depth!
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-tilted.png') });
    const tiltedStageBuf = await page.locator('#hero-pillars-stage').screenshot({ type: 'png' });
    const tiltedPixels = await analyzePillarsPixels(page, tiltedStageBuf);

    assertCheck(
      'Hero v7 Gate 3: Drag-orbit rotates cube in 3D & renders cyan + ember-gold volume at tilted angle',
      Math.abs((tiltedOrbit.tilt ?? 0) - (beforeOrbit.tilt ?? 0)) > 0.35 &&
        tiltedPixels.cyanPixels > 2200 &&
        tiltedPixels.emberGoldPixels > 900 &&
        tiltedPixels.maxCornerDelta <= 4,
      `tilt=${beforeOrbit.tilt}->${tiltedOrbit.tilt}, yaw=${beforeOrbit.yaw}->${tiltedOrbit.yaw}, tiltedCyan=${tiltedPixels.cyanPixels}, tiltedEmber=${tiltedPixels.emberGoldPixels}, cornerDelta=${tiltedPixels.maxCornerDelta}`,
    );

    // Restore resting isometric view for 14/14 landmark hover & click test
    await page.evaluate(() => {
      window.__pillarsNebulaCtrl?.setOrbit(Math.PI / 4, (32.4 * Math.PI) / 180);
    });
    await page.waitForTimeout(160);

    // Verify ALL 14 ✦ project landmarks are individually hoverable!
    const allIds = await page.evaluate(() =>
      (window.__pillarsNebulaState?.visibleLandmarks || []).map((l) => l.id),
    );
    const hoveredSuccess = [];
    const hoveredFailed = [];
    for (const id of allIds) {
      const target = await page.evaluate((targetId) => {
        const list = window.__pillarsNebulaState?.visibleLandmarks || [];
        return list.find((l) => l.id === targetId) || null;
      }, id);
      if (!target) {
        hoveredFailed.push(`${id}:missing`);
        continue;
      }
      await page.mouse.move(target.clientX, target.clientY, { steps: 2 });
      await page.waitForTimeout(30);
      const got = await page.evaluate(() => window.__pillarsNebulaState?.hoveredProjectId);
      if (got === id) {
        hoveredSuccess.push(id);
      } else {
        hoveredFailed.push(`${id}:got=${got}`);
      }
    }

    // Hover iconic 'slarp' landmark specifically for the clean star-hover QA screenshot
    const slarpStar = await page.evaluate(() => {
      const list = window.__pillarsNebulaState?.visibleLandmarks || [];
      return list.find((l) => l.id === 'slarp') || list[0] || null;
    });
    if (slarpStar) {
      await page.mouse.move(slarpStar.clientX - 18, slarpStar.clientY - 12, { steps: 3 });
      await page.mouse.move(slarpStar.clientX, slarpStar.clientY, { steps: 4 });
      await page.waitForTimeout(220);
    }

    const starHoverState = await page.evaluate(() => {
      const coordEl = document.getElementById('hero-pillars-coord');
      const heroRect = document.getElementById('hero')?.getBoundingClientRect();
      const stageRect = document.getElementById('hero-pillars-stage')?.getBoundingClientRect();
      const coordRect = coordEl?.getBoundingClientRect();
      return {
        pillars: window.__pillarsNebulaState,
        cursorHoverClass: document.getElementById('hero-pillars-overlay')?.classList.contains('is-beacon-hover'),
        coordVisible: coordEl?.classList.contains('is-visible'),
        coordText: coordEl?.textContent?.replace(/\s*\+\s*$/, '').trim(),
        coordOutsideStage: Boolean(coordRect && stageRect && coordRect.left >= stageRect.right - 20),
        coordDistFromRight: heroRect && coordRect ? Math.round(heroRect.right - coordRect.right) : 999,
      };
    });

    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-hero-star-hover.png') });

    assertCheck(
      'Hero v8 Gate 4: All 14 ✦ landmarks individually hoverable & outer-corner 3D spatial coord HUD updates',
      hoveredSuccess.length === 14 &&
        hoveredFailed.length === 0 &&
        starHoverState.cursorHoverClass === true &&
        starHoverState.coordVisible === true &&
        starHoverState.coordOutsideStage === true &&
        starHoverState.coordDistFromRight <= 64 &&
        /^X [+-]\d\.\d{2} · Y [+-]\d\.\d{2} · Z [+-]\d\.\d{2} · \d{2} /.test(starHoverState.coordText || ''),
      `hoverable=${hoveredSuccess.length}/14, failed=[${hoveredFailed.join(',')}], coord="${starHoverState.coordText}", rightGap=${starHoverState.coordDistFromRight}px`,
    );

    // Keyboard accessibility check on #hero-pillars-overlay
    await page.mouse.move(10, 10);
    await page.evaluate(() => document.getElementById('hero-pillars-overlay')?.blur());
    await page.waitForTimeout(80);
    await page.locator('#hero-pillars-overlay').focus();
    await page.waitForTimeout(80);
    const kbFirst = await page.evaluate(() => window.__pillarsNebulaState?.hoveredProjectId);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(80);
    const kbSecond = await page.evaluate(() => window.__pillarsNebulaState?.hoveredProjectId);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);

    assertCheck(
      'Hero v7 Gate 5: Keyboard accessibility cycles ✦ project landmarks on #hero-pillars-overlay',
      Boolean(kbFirst) && Boolean(kbSecond) && kbFirst !== kbSecond,
      `focus=${kbFirst} -> ArrowRight=${kbSecond}`,
    );

    // Click 'cranio-calib' landmark and verify smooth scroll to target 100svh spread
    const clickTarget = await page.evaluate(() => {
      const list = window.__pillarsNebulaState?.visibleLandmarks || [];
      return list.find((l) => l.id === 'cranio-calib') || list[0] || null;
    });
    if (clickTarget) {
      await page.mouse.move(clickTarget.clientX, clickTarget.clientY, { steps: 3 });
      await page.waitForTimeout(100);
      await page.mouse.click(clickTarget.clientX, clickTarget.clientY);
      await page
        .waitForFunction(
          (id) => {
            const sec = document.getElementById(`project-${id}`);
            return Boolean(sec && Math.abs(sec.getBoundingClientRect().top) <= 80);
          },
          clickTarget.id,
          { timeout: 4500 },
        )
        .catch(() => {});
    }

    const afterStarClick = await page.evaluate((expectedId) => {
      const targetSec = expectedId ? document.getElementById(`project-${expectedId}`) : null;
      const rect = targetSec ? targetSec.getBoundingClientRect() : null;
      return {
        beaconClickCount: window.__pillarsNebulaState?.beaconClickCount ?? 0,
        lastSelectedProjectId: window.__pillarsNebulaState?.lastSelectedProjectId ?? null,
        scrollY: Math.round(window.scrollY),
        targetTopOffset: rect ? Math.round(Math.abs(rect.top)) : 9999,
        flutedPaused: window.__flutedGlassState?.paused,
        pillarsPaused: window.__pillarsNebulaState?.paused,
      };
    }, clickTarget?.id);

    assertCheck(
      'Hero v9 Gate 6: Clicking cranio-calib ✦ landmark scrolls to #project-cranio-calib & pauses both offscreen Hero WebGL2 canvases',
      Boolean(clickTarget) &&
        clickTarget.id === 'cranio-calib' &&
        afterStarClick.beaconClickCount >= 1 &&
        afterStarClick.lastSelectedProjectId === 'cranio-calib' &&
        afterStarClick.scrollY > 500 &&
        afterStarClick.targetTopOffset <= 120 &&
        afterStarClick.flutedPaused === true &&
        afterStarClick.pillarsPaused === true,
      `clicked=${afterStarClick.lastSelectedProjectId}, scrollY=${afterStarClick.scrollY}, delta=${afterStarClick.targetTopOffset}px, flutedPaused=${afterStarClick.flutedPaused}, pillarsPaused=${afterStarClick.pillarsPaused}`,
    );

    // Capture Desktop 05 CranioCalib Sculptural 3/4 Resting Skull QA Screenshot (~23 deg yaw, -4 deg tilt)
    await page.mouse.move(10, 10);
    await page.waitForTimeout(320);
    const cranioRest = await page.evaluate(() => ({
      ...(window.__projectArtworksState?.['cranio-calib'] || {}),
    }));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-cranio-calib-rest.png') });

    // Move pointer over CranioCalib canvas to pure 0 deg frontal skull pose & capture frontal QA screenshot
    const cranioBox = await page.locator('#project-cranio-calib canvas[data-artwork]').boundingBox();
    const frontalX = cranioBox.x + cranioBox.width * 0.256;
    const frontalY = cranioBox.y + cranioBox.height * 0.64;
    await page.mouse.move(frontalX, frontalY, { steps: 10 });
    await page.waitForTimeout(480);
    const cranioFrontal = await page.evaluate(() => ({
      ...(window.__projectArtworksState?.['cranio-calib'] || {}),
    }));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-cranio-calib-frontal.png') });

    // Drag CranioCalib horizontally to rotate to ~88-90 deg lateral cephalometric skull profile & capture!
    const ccStartX = cranioBox.x + cranioBox.width * 0.20;
    const ccStartY = cranioBox.y + cranioBox.height * 0.50;
    await page.mouse.move(ccStartX, ccStartY);
    await page.mouse.down();
    await page.mouse.move(ccStartX + 136, ccStartY + 10, { steps: 16 });
    await page.mouse.up();
    await page.mouse.move(10, 10);
    await page.waitForTimeout(360);
    const cranioProfile = await page.evaluate(() => ({
      ...(window.__projectArtworksState?.['cranio-calib'] || {}),
    }));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-cranio-calib-profile.png') });

    // Click CranioCalib to trigger golden Vertex->Menton cephalometric CT scan plane
    await page.mouse.click(cranioBox.x + cranioBox.width * 0.5, cranioBox.y + cranioBox.height * 0.5);
    await page.waitForTimeout(180);
    const cranioClicked = await page.evaluate(() => ({
      ...(window.__projectArtworksState?.['cranio-calib'] || {}),
    }));

    assertCheck(
      'CranioCalib 3D ASCII Landmarked Skull Gate (landmarks >= 8, asciiCells >= 400, 3/4 + frontal + profile + CT scan)',
      (cranioRest.landmarksCount ?? 0) >= 8 &&
        (cranioRest.asciiCellsRendered ?? 0) >= 400 &&
        (cranioRest.currentYaw ?? 0) >= 0.25 &&
        (cranioRest.currentYaw ?? 0) <= 0.55 &&
        Math.abs(cranioFrontal.currentYaw ?? 9) <= 0.14 &&
        Math.abs((cranioProfile.currentYaw ?? 0) - (cranioRest.currentYaw ?? 0)) > 0.75 &&
        (cranioClicked.clickCount ?? 0) >= 1,
      `landmarks=${cranioRest.landmarksCount}, asciiCells=${cranioRest.asciiCellsRendered}, restYaw=${cranioRest.currentYaw}, frontalYaw=${cranioFrontal.currentYaw}, profileYaw=${cranioProfile.currentYaw}, tilt=${cranioProfile.currentTilt}, clicks=${cranioClicked.clickCount}`,
    );

    // Capture Desktop 04 Design Canvas QA Screenshot (resting visual-first composition) + test click-to-drop pin
    await page.locator('#project-design-canvas').scrollIntoViewIfNeeded();
    await page.mouse.move(10, 10);
    await page.waitForTimeout(360);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-design-canvas.png') });

    const dcBox = await page.locator('#project-design-canvas canvas[data-artwork]').boundingBox();
    await page.mouse.click(dcBox.x + dcBox.width * 0.42, dcBox.y + dcBox.height * 0.64);
    await page.waitForTimeout(180);
    const dcAfterClick = await page.evaluate(() => ({
      ...(window.__projectArtworksState?.['design-canvas'] || {}),
    }));

    assertCheck(
      'Design Canvas Direct Manipulation Gate (click drops new numbered pin & triggers AI tether)',
      (dcAfterClick.clickCount ?? 0) >= 1 && (dcAfterClick.userPinCount ?? 0) >= 1,
      `clicks=${dcAfterClick.clickCount}, userPins=${dcAfterClick.userPinCount}`,
    );

    // Capture Desktop 03 Iris QA Screenshot
    await page.locator('#project-iris').scrollIntoViewIfNeeded();
    await page.mouse.move(10, 10);
    await page.waitForTimeout(320);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'desktop-1440-p03-iris.png') });

    // Scroll back to top for Sun, Links & Typography checks
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);

    // Check Pure Unrefracted Micro-ASCII Hero Sun Gate (zero fluted ribs, zero meniscus arc, seamless #06070A flanks, pointer responsive)
    const sunBandBuf = await page.locator('#hero-fluted-stage').screenshot({ type: 'png' });
    const sunPixels = await analyzeHeroSunPixels(page, sunBandBuf);

    // Exercise pointer solar wake & click ripple directly over Hero Sun
    const sunBox = await page.locator('#hero-fluted-stage').boundingBox();
    const sunBefore = await page.evaluate(() => ({
      disturbanceCount: window.__flutedGlassState?.disturbanceCount ?? 0,
      pulseCount: window.__flutedGlassState?.pulseCount ?? 0,
    }));
    await page.mouse.move(sunBox.x + sunBox.width * 0.42, sunBox.y + sunBox.height * 0.35);
    await page.mouse.move(sunBox.x + sunBox.width * 0.58, sunBox.y + sunBox.height * 0.40, { steps: 8 });
    await page.mouse.click(sunBox.x + sunBox.width * 0.50, sunBox.y + sunBox.height * 0.32);
    await page.waitForTimeout(160);
    const sunAfter = await page.evaluate(() => ({ ...window.__flutedGlassState }));

    const flState = heroAudit.flutedState || {};
    const desktopCellRatio = (flState.cellWidthCss ?? 0) / Math.max(0.1, flState.fontSizeCss ?? 1);
    assertCheck(
      'Solar v10 Pure Micro-ASCII Hero Sun Gate (0 fluted ribs, 0 meniscus line, seamless #06070A flanks, pointer/click responsive)',
      flState.presetId === 'solar_sun' &&
        flState.flutedOverlay === false &&
        (flState.fluteCount ?? -1) === 0 &&
        (flState.activeContexts ?? -1) === 0 &&
        (flState.asciiCols ?? 0) >= 320 &&
        (flState.cellWidthCss ?? 99) <= 4.5 &&
        (flState.fontSizeCss ?? 99) <= 7.0 &&
        (flState.cellWidthCss ?? 0) >= (flState.fontSizeCss ?? 99) * 0.63 &&
        (flState.activeGlyphCells ?? 0) > 0 &&
        sunPixels.maxFlankDelta <= 2 &&
        sunPixels.maxBottomDelta <= 2 &&
        sunPixels.emberGoldPixels >= 200 &&
        (sunAfter.disturbanceCount ?? 0) > sunBefore.disturbanceCount &&
        (sunAfter.pulseCount ?? 0) > sunBefore.pulseCount,
      `grid=${flState.asciiCols}x${flState.asciiRows}, ratio=${desktopCellRatio.toFixed(3)}, flutes=${flState.fluteCount}, flankDelta=${sunPixels.maxFlankDelta}, botDelta=${sunPixels.maxBottomDelta}, sunEmberPx=${sunPixels.emberGoldPixels}, disturbances=${sunBefore.disturbanceCount}->${sunAfter.disturbanceCount}, pulses=${sunAfter.pulseCount}`,
    );

    // Pure typographic github ↗ / huggingface ↗ / linkedin ↗ / resume ↗ + real resume.pdf (> 50 KB) + Colophon socials
    const resumeFetch = await page.evaluate(async () => {
      const res = await fetch('assets/docs/resume.pdf');
      const buf = new Uint8Array(await res.arrayBuffer());
      return { status: res.status, bytes: buf.length, head: String.fromCharCode(...buf.slice(0, 5)) };
    });
    const actionsAllPure =
      heroAudit.actionsBelowTitle &&
      heroAudit.actionItems.length === 4 &&
      heroAudit.actionItems.every(
        (a) =>
          a.tag === 'a' &&
          a.bg === 'rgba(0, 0, 0, 0)' &&
          a.bgImg === 'none' &&
          a.border === 0 &&
          a.outline === 'none' &&
          a.shadow === 'none',
      );
    const linkedinHero = heroAudit.actionItems.find((a) => a.id === 'hero-action-linkedin');
    const hfHero = heroAudit.actionItems.find((a) => a.id === 'hero-action-huggingface');
    const colophonSocials = await page.evaluate(
      ({ expectedLinkedin, expectedHf }) => {
        const slot = document.getElementById('footer-social-slot');
        const liLink = slot ? slot.querySelector(`a[href="${expectedLinkedin}"]`) : null;
        const hfLink = slot ? slot.querySelector(`a[href="${expectedHf}"]`) : null;
        return {
          slotVisible: Boolean(slot && !slot.hidden),
          linkedinFound: Boolean(liLink),
          linkedinText: liLink?.textContent?.trim() || '',
          hfFound: Boolean(hfLink),
          hfText: hfLink?.textContent?.trim() || '',
          hfTarget: hfLink?.getAttribute('target') || '',
          hfRel: hfLink?.getAttribute('rel') || '',
        };
      },
      { expectedLinkedin: EXPECTED_LINKEDIN_URL, expectedHf: EXPECTED_HUGGINGFACE_URL },
    );
    assertCheck(
      'Hero Pure Typographic Links (github, huggingface, linkedin, resume), Colophon Socials & Real Resume PDF (> 50 KB) Gate',
      actionsAllPure &&
        resumeFetch.status === 200 &&
        resumeFetch.head === '%PDF-' &&
        resumeFetch.bytes > 50_000 &&
        Boolean(hfHero) &&
        hfHero.tag === 'a' &&
        hfHero.href === EXPECTED_HUGGINGFACE_URL &&
        hfHero.target === '_blank' &&
        (hfHero.rel || '').includes('noopener') &&
        hfHero.text.includes('huggingface') &&
        hfHero.text.includes('↗') &&
        Boolean(linkedinHero) &&
        linkedinHero.tag === 'a' &&
        linkedinHero.href === EXPECTED_LINKEDIN_URL &&
        linkedinHero.target === '_blank' &&
        (linkedinHero.rel || '').includes('noopener') &&
        linkedinHero.text.includes('linkedin') &&
        linkedinHero.text.includes('↗') &&
        colophonSocials.slotVisible &&
        colophonSocials.linkedinFound &&
        colophonSocials.linkedinText.includes('linkedin') &&
        colophonSocials.hfFound &&
        colophonSocials.hfText.includes('huggingface') &&
        colophonSocials.hfTarget === '_blank' &&
        colophonSocials.hfRel.includes('noopener'),
      `actions=${heroAudit.actionItems.map((a) => a.text).join('|')}, hfHero=${hfHero?.href}, colophonHf=${colophonSocials.hfFound}, linkedinHero=${linkedinHero?.href}, colophonLi=${colophonSocials.linkedinFound}, resume=${resumeFetch.status}(${resumeFetch.bytes}B)`,
    );

    // Typography Gate (100% JetBrains Mono)
    const fontAudit = await page.evaluate(() => {
      const selectors = [
        'body',
        'h1',
        '.hero-action-link',
        '.hero-pillars-coord',
        '.project-page h2',
        '.project-essence',
        '.project-meta',
        '.project-link',
        '.colophon',
      ];
      const checks = selectors.map((sel) => {
        const el = document.querySelector(sel);
        const ff = el ? getComputedStyle(el).fontFamily : 'MISSING';
        return { sel, ff, ok: /^["']?JetBrains Mono["']?/i.test(ff.trim()) };
      });
      const loaded = Array.from(document.fonts || []).some(
        (f) => /JetBrains Mono/i.test(f.family) && f.status === 'loaded',
      );
      return { checks, loaded };
    });
    assertCheck(
      'Typography Gate (JetBrains Mono computed across all key elements)',
      fontAudit.checks.every((r) => r.ok),
      `fontLoaded=${fontAudit.loaded}, checked=${fontAudit.checks.length}`,
    );

    // One-Page-One-Project Gate + 25/25 Live Rendered Public Repo Links + Layout Alternation + Removed Projects Absent
    const projectGate = await page.evaluate(
      ({ expectedRepos, removedIds }) => {
        const vh = window.innerHeight;
        const pages = Array.from(document.querySelectorAll('.project-page'));
        const shortPages = [];
        const blankCanvases = [];
        const renderedIds = pages.map((p) => p.dataset.projectId);
        const lingeringRemoved = removedIds.filter((id) => renderedIds.includes(id));

        const layouts = pages.map((p) => {
          const cls = Array.from(p.classList).find((c) => c.startsWith('layout-')) || 'none';
          return cls;
        });
        const consecutiveDupLayouts = [];
        for (let i = 1; i < layouts.length; i += 1) {
          if (layouts[i] === layouts[i - 1]) {
            consecutiveDupLayouts.push(`${renderedIds[i - 1]}&${renderedIds[i]}(${layouts[i]})`);
          }
        }

        const cranioSec = document.getElementById('project-cranio-calib');
        const cranioLinks = cranioSec ? cranioSec.querySelectorAll('a[href]').length : -1;
        const cranioStatus = cranioSec?.querySelector('.project-status')?.textContent?.trim() || '';

        for (const sec of pages) {
          const rect = sec.getBoundingClientRect();
          if (rect.height < vh * 0.95) shortPages.push(`${sec.id}:${Math.round(rect.height)}px`);
          const canvas = sec.querySelector('canvas[data-artwork]');
          let inkPixels = 0;
          let brightPixels = 0;
          if (canvas && canvas.width > 0 && canvas.height > 0) {
            const ctx = canvas.getContext('2d');
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            for (let i = 0; i < data.length; i += 24) {
              if (data[i + 3] > 16) {
                inkPixels += 1;
                if (Math.max(data[i], data[i + 1], data[i + 2]) > 120) brightPixels += 1;
              }
            }
          }
          if (inkPixels < 25 || brightPixels < 20) {
            blankCanvases.push(`${sec.id}(ink=${inkPixels},bright=${brightPixels})`);
          }
        }

        const renderedHrefs = new Set(Array.from(document.querySelectorAll('a[href]')).map((a) => a.href));
        const missingRendered = expectedRepos.filter((url) => !renderedHrefs.has(url));
        const cornerText = document.getElementById('corner-index')?.textContent?.trim() || '';
        return {
          pageCount: pages.length,
          shortPages,
          blankCanvases,
          missingRendered,
          lingeringRemoved,
          consecutiveDupLayouts,
          hasDesignCanvas: renderedIds.includes('design-canvas'),
          hasCranioCalib: renderedIds.includes('cranio-calib'),
          cranioLinks,
          cranioStatus,
          cornerText,
        };
      },
      { expectedRepos: EXPECTED_PUBLIC_REPOS, removedIds: REMOVED_PROJECT_IDS },
    );

    assertCheck(
      'One-Page-One-Project Gate (14 curated spreads + 0 dup consecutive layouts + CranioCalib private showcase + 5 removed projects absent)',
      projectGate.pageCount === 14 &&
        projectGate.shortPages.length === 0 &&
        projectGate.blankCanvases.length === 0 &&
        projectGate.lingeringRemoved.length === 0 &&
        projectGate.consecutiveDupLayouts.length === 0 &&
        projectGate.hasDesignCanvas === true &&
        projectGate.hasCranioCalib === true &&
        projectGate.cranioLinks === 0 &&
        projectGate.cranioStatus === 'private preview' &&
        projectGate.cornerText.endsWith('/ 14'),
      `pages=${projectGate.pageCount}, short=${projectGate.shortPages.length}, blank=${projectGate.blankCanvases.length}, dupLayouts=[${projectGate.consecutiveDupLayouts.join(',')}], cranioPrivate=${projectGate.cranioLinks === 0 && projectGate.cranioStatus === 'private preview'}, lingeringRemoved=[${projectGate.lingeringRemoved.join(',')}], corner="${projectGate.cornerText}"`,
    );

    assertCheck(
      'Rendered DOM 25/25 Curated Public GitHub Repo Links Gate',
      projectGate.missingRendered.length === 0,
      projectGate.missingRendered.length
        ? `Missing: ${projectGate.missingRendered.join(', ')}`
        : '25/25 curated public repos clickable in rendered pages',
    );

    // Flat-Solid Versine UI Gate
    const versineAudit = await page.evaluate(() => {
      const selectors = [
        '.hero-action-link',
        '.hero-pillars-coord',
        '.pillars-overlay-canvas',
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

    // Slarp copy guardrails
    const slarpAudit = await page.evaluate((vendors) => {
      const txt = document.getElementById('project-slarp')?.textContent?.toLowerCase() || '';
      const hits = vendors.filter((v) => txt.includes(v));
      const hasCanonical = txt.includes('heard / read / saw') && txt.includes('ask slarpy');
      return { hits, hasCanonical };
    }, SLARP_FORBIDDEN_VENDORS);

    assertCheck(
      'Slarp copy guardrails (0 AI vendor leaks, canonical Heard / Read / Saw & Ask Slarpy)',
      slarpAudit.hits.length === 0 && slarpAudit.hasCanonical,
      slarpAudit.hits.length ? `Forbidden: ${slarpAudit.hits.join(', ')}` : 'Clean canonical copy',
    );

    // Offscreen WebGL2 pause at Colophon + corner coordinate check
    await page.locator('#colophon').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const colophonState = await page.evaluate(() => {
      const colophonRect = document.getElementById('colophon')?.getBoundingClientRect();
      return {
        flutedPaused: window.__flutedGlassState?.paused,
        pillarsPaused: window.__pillarsNebulaState?.paused,
        totalContexts:
          (window.__flutedGlassState?.activeContexts ?? 0) +
          (window.__pillarsNebulaState?.activeContexts ?? 0),
        cornerVisible: document.getElementById('corner-coord')?.classList.contains('is-visible'),
        colophonFullVh: Boolean(colophonRect && colophonRect.height >= window.innerHeight * 0.95),
      };
    });

    assertCheck(
      'Offscreen auto-pause (both WebGL2 contexts) & full-viewport colophon isolation',
      colophonState.totalContexts <= 2 &&
        colophonState.flutedPaused === true &&
        colophonState.pillarsPaused === true &&
        colophonState.colophonFullVh === true &&
        colophonState.cornerVisible === false &&
        desktopConsoleErrors.length === 0 &&
        desktopPageErrors.length === 0,
      `contexts=${colophonState.totalContexts}, flutedPaused=${colophonState.flutedPaused}, pillarsPaused=${colophonState.pillarsPaused}, colophonFullVh=${colophonState.colophonFullVh}`,
    );

    await desktopCtx.close();

    // prefers-reduced-motion: reduce check
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await rmPage
      .waitForFunction(() => window.__pillarsNebulaState?.volumeLoaded === true, { timeout: 10000 })
      .catch(() => {});
    await rmPage.waitForTimeout(260);
    const rmState = await rmPage.evaluate(() => ({
      flutedPaused: window.__flutedGlassState?.paused,
      pillarsPaused: window.__pillarsNebulaState?.paused,
      volumeLoaded: window.__pillarsNebulaState?.volumeLoaded,
      animatingArt: document.querySelectorAll('canvas[data-artwork][data-animating="true"]').length,
    }));
    assertCheck(
      'prefers-reduced-motion: reduce pauses Sun WebGL2, Pillars WebGL2, and Artworks cleanly',
      rmState.flutedPaused === true &&
        rmState.pillarsPaused === true &&
        rmState.volumeLoaded === true &&
        rmState.animatingArt === 0,
      JSON.stringify(rmState),
    );
    await rmCtx.close();
  } finally {
    await browser.close();
  }

  // Cross-Engine WebKit (Safari Engine) Verification at 1440x900
  const webkitBrowser = await webkit.launch({ headless: true });
  try {
    const webkitCtx = await webkitBrowser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const webkitPage = await webkitCtx.newPage();
    const webkitConsoleErrors = [];
    const webkitPageErrors = [];
    const webkitBadResponses = [];

    webkitPage.on('console', (msg) => {
      if (msg.type() === 'error') webkitConsoleErrors.push(msg.text());
    });
    webkitPage.on('pageerror', (err) => webkitPageErrors.push(err.message));
    webkitPage.on('response', (res) => {
      if (res.status() >= 400) webkitBadResponses.push(`${res.status()} ${res.url()}`);
    });

    await webkitPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await webkitPage.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    });
    await webkitPage.waitForFunction(() => window.__pillarsNebulaState?.volumeLoaded === true, {
      timeout: 15000,
    });
    await webkitPage.waitForTimeout(340);

    // Match resting isometric orbit angle for direct 1:1 Chromium vs WebKit comparison
    await webkitPage.evaluate(() => {
      window.__pillarsNebulaCtrl?.setOrbit(Math.PI / 4, (32.4 * Math.PI) / 180);
    });
    await webkitPage.waitForTimeout(180);

    await webkitPage.screenshot({ path: path.join(SCREENSHOTS_DIR, 'webkit-1440-hero-rest.png') });
    const webkitStageBuf = await webkitPage.locator('#hero-pillars-stage').screenshot({ type: 'png' });
    const webkitPixels = await analyzePillarsPixels(webkitPage, webkitStageBuf);
    const webkitSunBuf = await webkitPage.locator('#hero-fluted-stage').screenshot({ type: 'png' });
    const webkitSunPixels = await analyzeHeroSunPixels(webkitPage, webkitSunBuf);
    const webkitState = await webkitPage.evaluate(() => ({
      pillars: window.__pillarsNebulaState,
      sun: window.__flutedGlassState,
    }));

    assertCheck(
      'WebKit (Safari Engine) 1440x900 Pure Micro-ASCII Sun & Pillars O III Volume Gate',
      webkitConsoleErrors.length === 0 &&
        webkitPageErrors.length === 0 &&
        webkitBadResponses.length === 0 &&
        webkitState.sun?.flutedOverlay === false &&
        webkitSunPixels.maxFlankDelta <= 2 &&
        webkitSunPixels.maxBottomDelta <= 2 &&
        webkitSunPixels.emberGoldPixels >= 200 &&
        webkitState.pillars?.webglReady === true &&
        webkitState.pillars?.volumeLoaded === true &&
        webkitState.pillars?.texture3DActive === true &&
        webkitPixels.cyanPixels > 3000 &&
        webkitPixels.emberGoldPixels > 1200 &&
        webkitPixels.maxCornerDelta <= 4,
      `sunFlankDelta=${webkitSunPixels.maxFlankDelta}, sunBotDelta=${webkitSunPixels.maxBottomDelta}, sunEmberPx=${webkitSunPixels.emberGoldPixels}, cyan=${webkitPixels.cyanPixels}, emberGold=${webkitPixels.emberGoldPixels}, cornerDelta=${webkitPixels.maxCornerDelta}, errs=${webkitConsoleErrors.length + webkitPageErrors.length + webkitBadResponses.length}`,
    );

    await webkitCtx.close();
  } finally {
    await webkitBrowser.close();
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
