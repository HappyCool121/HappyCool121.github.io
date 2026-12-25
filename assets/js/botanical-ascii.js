/**
 * Old AdRouter-inspired Courier New <pre> Botanical ASCII Canopy + Drifting Leaves.
 * Renders subtle pastel monochrome/blossom ASCII crowns along the outer margins of the
 * daylight studio frame so editorial foreground copy retains crisp contrast via a 1px
 * #FFFFFF glyph halo without opaque boxed backdrops.
 */

const CANOPY_WORD = 'IMARI';

const PALETTE_BLOSSOM = [
  '#C7D5F4',
  '#B6C8F0',
  '#D9C7E8',
  '#C4D0E8',
  '#9CB4EA',
  '#DFD0EC',
];

const PALETTE_BRANCH = [
  '#C5CEDE',
  '#B4C0D6',
  '#CFD7E6',
];

/**
 * Deterministic PRNG so the botanical ASCII canopy stays reproducible across reloads.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Procedurally paint a sculptural botanical ASCII crown into an HTML <pre> string.
 * @param {'left'|'right'} side
 */
function buildBotanicalPreHtml(side) {
  const cols = 48;
  const rows = 28;
  const rng = mulberry32(side === 'left' ? 12101 : 12109);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));

  // Branch backbone curving from outer top corner inward
  const branchCenters = [
    { x: 0.08, y: 0.14, r: 0.28 },
    { x: 0.24, y: 0.18, r: 0.26 },
    { x: 0.44, y: 0.15, r: 0.22 },
    { x: 0.62, y: 0.11, r: 0.18 },
    { x: 0.14, y: 0.40, r: 0.24 },
    { x: 0.32, y: 0.36, r: 0.19 },
    { x: 0.10, y: 0.64, r: 0.17 },
    { x: 0.22, y: 0.56, r: 0.14 },
  ];

  let wordIdx = 0;

  for (let y = 0; y < rows; y += 1) {
    const ny = y / (rows - 1);
    for (let x = 0; x < cols; x += 1) {
      const lx = side === 'left' ? x / (cols - 1) : 1 - x / (cols - 1);

      // Compute blossom lobe density
      let density = 0;
      for (const lobe of branchCenters) {
        const dx = (lx - lobe.x) * 1.05;
        const dy = (ny - lobe.y) * 1.15;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < lobe.r) {
          density = Math.max(density, 1 - d / lobe.r);
        }
      }

      // Delicate arched twig spine
      const twigY = 0.12 + 0.32 * Math.pow(lx, 1.45) + 0.04 * Math.sin(lx * 7.0);
      const isTwig = lx < 0.72 && Math.abs(ny - twigY) < 0.032;
      const isSubTwig = lx < 0.34 && Math.abs(ny - (0.34 + lx * 0.85)) < 0.028;

      const jitter = rng();
      if (isTwig || isSubTwig) {
        const ch = side === 'left' ? (jitter > 0.4 ? '\\' : '-') : (jitter > 0.4 ? '/' : '-');
        const col = PALETTE_BRANCH[Math.floor(rng() * PALETTE_BRANCH.length)];
        grid[y][x] = `<span style="color:${col}">${ch}</span>`;
      } else if (density > 0.18 && jitter < density * 0.88) {
        let ch;
        if (density > 0.60) {
          ch = CANOPY_WORD[wordIdx % CANOPY_WORD.length];
          wordIdx += 1;
        } else if (density > 0.38) {
          const glyphs = ['*', '+', '~', 'o', ':'];
          ch = glyphs[Math.floor(rng() * glyphs.length)];
        } else {
          const mist = ['.', ':', ',', '\''];
          ch = mist[Math.floor(rng() * mist.length)];
        }
        const col = PALETTE_BLOSSOM[Math.floor(rng() * PALETTE_BLOSSOM.length)];
        grid[y][x] = `<span style="color:${col}">${ch}</span>`;
      }
    }
  }

  return grid
    .map((row) => row.map((cell) => cell ?? ' ').join(''))
    .join('\n');
}

export function initBotanicalAscii(leftPre, rightPre, leafLayer) {
  if (leftPre) {
    leftPre.innerHTML = buildBotanicalPreHtml('left');
  }
  if (rightPre) {
    rightPre.innerHTML = buildBotanicalPreHtml('right');
  }

  if (!leafLayer) return { setPaused() {} };

  // Create 12 subtle drifting ASCII leaf tokens along the outer margins
  const leafChars = ['~', '*', 'v', '\'', ',', '+'];
  const leafColors = ['#9CB4EA', '#C7B5E8', '#90B8F5', '#B9C7E4'];
  const leaves = [];

  for (let i = 0; i < 12; i += 1) {
    const el = document.createElement('span');
    el.className = 'ascii-leaf';
    el.textContent = leafChars[i % leafChars.length];
    el.style.color = leafColors[i % leafColors.length];
    // Cluster leaves predominantly near the left & right studio frame edges
    const onLeft = i % 2 === 0;
    const xPct = onLeft ? 2 + ((i * 5) % 16) : 82 + ((i * 4) % 15);
    const delay = -((i * 2.1) % 14);
    const duration = 13 + (i % 5) * 2.6;
    const sway = (onLeft ? 1 : -1) * (12 + (i % 4) * 6);

    el.style.left = `${xPct}%`;
    el.style.setProperty('--leaf-delay', `${delay.toFixed(1)}s`);
    el.style.setProperty('--leaf-duration', `${duration.toFixed(1)}s`);
    el.style.setProperty('--leaf-sway', `${sway}px`);
    leafLayer.appendChild(el);
    leaves.push(el);
  }

  return {
    setPaused(paused) {
      leafLayer.classList.toggle('is-paused', Boolean(paused));
    },
  };
}
