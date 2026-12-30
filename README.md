# HappyCool121.github.io

Ultra-minimalist **Solar Dark Edition (v7)** `JetBrains Mono` portfolio gallery for **Imari (`@HappyCool121`)** — covering real-time optical shaders, volumetric raymarching, Metal-cpp raytracing, spatial AI canvases, SwiftUI mobile products, and systems engineering.

## Architecture

- **Static Root-Ready for GitHub Pages:** Pure HTML, CSS, and vanilla ES modules (`index.html`, `.nojekyll`, `assets/`) on deep obsidian space (`#06070A`) with zero build step.
- **Semicircular Solar Fluted Glass + Micro-ASCII Sun:** Single-lease two-pass WebGL2 optical refraction Sun (`assets/js/fluted-glass.js`) descending in a wide curved horizon arc from above, refracting a high-density `JetBrains Mono` micro-ASCII shallow-water simulation with pinpoint micro-dot wisps, CSS/Canvas2D fallback, offscreen `IntersectionObserver` pause, and `prefers-reduced-motion` support.
- **Real-Time 60 FPS WebGL2 + GLSL Volumetric Pillars of Creation Cube:** Procedural 3D volumetric nebula sculpture (`assets/js/pillars-nebula.js`) unpacking a deterministic `128×128×128` 3D slice atlas (`scripts/generate-pillars-volume.py` -> `assets/img/pillars-volume.png`) into a hardware WebGL2 `TEXTURE_3D` with front-to-back Beer-Lambert radiative transport, interleaved gradient noise jitter, pre-baked UV starlight photo-evaporative ember-gold rims over Hubble `O III` cyan-teal cavity gas, synchronized `2×` Retina `1px` convex-hull cube frame with outward tick marks and `X 1/2` / `Y 1/2` / `Z 1/2` labels, full 3D inertial drag-orbit, volumetric click light ripples, and 18 embedded clickable `✦` (`star4`) project landmarks.
- **One Page, One Project Gallery:** 18 full-viewport (`100svh`) dark-cosmos spreads (`assets/data/projects.js`) paired with 18 concept-matched `JetBrains Mono` ASCII and `4×4` Bayer-dither direct-manipulation artworks (`assets/js/project-artworks.js`).
- **Centralized Profile Config:** Edit `assets/js/profile-config.js` (`social.xUrl`, `social.linkedinUrl`, `social.email`) to automatically surface social links in the closing colophon.

## Local Generation & Verification

```bash
npm install
python3 scripts/generate-pillars-volume.py
npm run og
npm run verify
```

`scripts/verify-portfolio.mjs` verifies privacy gates, 30/30 public GitHub repository link coverage, Solar Dark v7 obsidian theme, WebGL2 `TEXTURE_3D` Pillars volume rendering across orbit angles, `X 1/2` / `Y 1/2` / `Z 1/2` technical frame, all 18 hoverable and clickable `✦` 3D project landmarks, keyboard accessibility, dual WebGL2 offscreen and `prefers-reduced-motion` pausing, `JetBrains Mono` typography, 18 full-viewport project spreads, Flat-Solid Versine UI invariants, `0px` horizontal overflow across `1440×900`, `1024×768`, `768×1024`, `390×844`, and `320×568`, and captures visual QA screenshots.
