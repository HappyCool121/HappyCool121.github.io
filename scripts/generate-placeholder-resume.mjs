#!/usr/bin/env node
/**
 * Deterministically generates a clean, valid single-page PDF 1.4 placeholder
 * resume at assets/docs/resume.pdf with zero external dependencies.
 *
 * Strictly public canonical links only (no personal email, phone, or private repos).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'docs');
const OUT_PATH = path.join(OUT_DIR, 'resume.pdf');

function pdfEscape(str) {
  let out = '';
  for (const ch of String(str)) {
    if (ch === '\\') out += '\\\\';
    else if (ch === '(') out += '\\(';
    else if (ch === ')') out += '\\)';
    else if (ch === '\u00b7') out += '\\267'; // middle dot in WinAnsiEncoding
    else if (ch === '\u2014') out += '\\227'; // em dash in WinAnsiEncoding
    else out += ch;
  }
  return out;
}

function buildContentStream() {
  const ops = [];

  const textLine = (font, size, x, y, rgb, str) => {
    ops.push(
      `BT`,
      `/${font} ${size} Tf`,
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`,
      `1 0 0 1 ${x} ${y} Tm`,
      `(${pdfEscape(str)}) Tj`,
      `ET`,
    );
  };

  const rule = (x1, y, x2, rgb, width = 0.6) => {
    ops.push(
      `q`,
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG`,
      `${width} w`,
      `${x1} ${y} m ${x2} ${y} l S`,
      `Q`,
    );
  };

  const INK = [0.059, 0.078, 0.118]; // #0F141E
  const BODY = [0.290, 0.322, 0.376]; // #4A5260
  const MUTED = [0.541, 0.576, 0.643]; // #8A93A4
  const SOLAR_ACCENT = [0.851, 0.412, 0.000]; // #D96900 solar amber accent
  const RULE_GRAY = [0.875, 0.894, 0.929]; // #DFE4ED

  // Top solar accent hairline
  rule(64, 738, 548, SOLAR_ACCENT, 1.2);

  // Header
  textLine('F2', 16.5, 64, 704, INK, 'imari (@happycool121) \u2014 resume (placeholder)');
  textLine('F1', 10, 64, 682, SOLAR_ACCENT, 'https://happycool121.github.io');
  textLine('F1', 10, 290, 682, BODY, 'https://github.com/HappyCool121');

  rule(64, 662, 548, RULE_GRAY, 0.6);

  // Notice block
  textLine('F2', 10.5, 64, 636, INK, '01 + status');
  textLine('F1', 9.8, 64, 616, BODY, 'This document is a clean public placeholder while the full');
  textLine('F1', 9.8, 64, 601, BODY, 'curriculum vitae is being prepared. Explore live demos and');
  textLine('F1', 9.8, 64, 586, BODY, 'verified public repositories at happycool121.github.io.');

  // Focus areas
  textLine('F2', 10.5, 64, 546, INK, '02 + engineering focus');
  const focusLines = [
    '- Real-time graphics, WebGL2 / GLSL optical shaders, Metal-cpp raytracing',
    '- Spatial AI interfaces, multiplayer graphs, local MCP developer tooling',
    '- Native iOS 17+ SwiftUI products and full-stack TypeScript / Python systems',
    '- Deterministic retrieval, constraint optimization, and algorithmic audio DSP',
  ];
  focusLines.forEach((line, i) => {
    textLine('F1', 9.6, 64, 526 - i * 16, BODY, line);
  });

  // Selected public builds
  textLine('F2', 10.5, 64, 434, INK, '03 + selected public work');
  const projects = [
    ['slarp', 'iOS 17+ video-to-knowledge app  (https://slarp.adrouter.co)'],
    ['fluted glass', 'Two-pass GLSL refraction studio (Fluted-Glass-Shader-Showcase)'],
    ['iris', 'Apple Silicon Metal-cpp RK4 geodesic black-hole raytracer'],
    ['canvas', 'Spatial branching AI conversation tree (https://canvas.adrouter.co)'],
    ['design canvas', 'Infinite DOM design canvas & pin-annotated MCP review plugin'],
    ['adrouter', 'Sponsored-compute AI gateway with isolated display channel'],
    ['mh1201', '220-page LaTeX Linear Algebra II textbook & web reader'],
  ];
  projects.forEach(([name, desc], i) => {
    const y = 412 - i * 22;
    textLine('F2', 9.5, 64, y, INK, name);
    textLine('F1', 9.2, 160, y, BODY, desc);
  });

  // Links
  rule(64, 236, 548, RULE_GRAY, 0.6);
  textLine('F2', 10.5, 64, 212, INK, '04 + canonical links');
  textLine('F1', 9.6, 64, 192, BODY, 'portfolio  https://happycool121.github.io/');
  textLine('F1', 9.6, 64, 176, BODY, 'github     https://github.com/HappyCool121');
  textLine('F1', 9.6, 64, 160, BODY, 'slarp      https://slarp.adrouter.co');
  textLine('F1', 9.6, 64, 144, BODY, 'canvas     https://canvas.adrouter.co');

  // Footer
  textLine('F1', 8.8, 64, 68, MUTED, 'imari · @happycool121 · placeholder pdf');
  textLine('F1', 9.5, 540, 68, SOLAR_ACCENT, '+');

  return ops.join('\n') + '\n';
}

function buildPdfBuffer() {
  const stream = buildContentStream();
  const streamLen = Buffer.byteLength(stream, 'utf8');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}endstream\nendobj\n`,
    '7 0 obj\n<< /Title (imari \\(@happycool121\\) - resume \\(placeholder\\)) /Author (Imari @HappyCool121) /Creator (scripts/generate-placeholder-resume.mjs) >>\nendobj\n',
  ];

  const chunks = [];
  let offset = 0;

  const pushStr = (s) => {
    const buf = Buffer.from(s, 'utf8');
    chunks.push(buf);
    offset += buf.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  const offsets = [0];
  for (const obj of objects) {
    offsets.push(offset);
    pushStr(obj);
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  return Buffer.concat(chunks);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const force = process.argv.includes('--force');
if (!force && fs.existsSync(OUT_PATH) && fs.statSync(OUT_PATH).size > 50_000) {
  console.log(`Refusing to overwrite real resume PDF (${fs.statSync(OUT_PATH).size} bytes). Pass --force to overwrite.`);
  process.exit(0);
}
const pdfBuf = buildPdfBuffer();
fs.writeFileSync(OUT_PATH, pdfBuf);
console.log(`Generated placeholder resume PDF (${pdfBuf.length} bytes): ${OUT_PATH}`);
