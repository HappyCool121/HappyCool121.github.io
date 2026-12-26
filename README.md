# HappyCool121.github.io

Ultra-minimalist `JetBrains Mono` portfolio gallery for **Imari (`@HappyCool121`)** — covering real-time optical shaders, Metal-cpp raytracing, spatial AI canvases, SwiftUI mobile products, and systems engineering.

## Architecture

- **Static Root-Ready for GitHub Pages:** Pure HTML, CSS, and vanilla ES modules (`index.html`, `.nojekyll`, `assets/`) with zero build step.
- **Plain Single-Lease WebGL2 Fluted Glass:** Quiet daylight two-pass GLSL optical refraction crown (`assets/js/fluted-glass.js`) with CSS fallback, offscreen `IntersectionObserver` pause, and `prefers-reduced-motion` support.
- **Monochrome Dot- & Ring-Matrix 3D Globe:** Interactive orthographic Earth globe (`assets/js/monochrome-globe.js`) using a compact Natural Earth 110m continent bitmask, pinpoint ocean dots, hollow continent rings, inertial pointer drag, and fleeting chromatic cursor sparkle accents.
- **One Page, One Project Gallery:** 18 full-viewport (`100svh`) spreads (`assets/data/projects.js`) paired with 18 concept-matched `JetBrains Mono` ASCII and `4×4` Bayer-dither generative artworks (`assets/js/project-artworks.js`) active only while in viewport.
- **Centralized Profile Config:** Edit `assets/js/profile-config.js` (`social.xUrl`, `social.linkedinUrl`, `social.email`) to automatically surface social links in the closing colophon.

## Local Verification

```bash
npm install
npm run verify
```

`scripts/verify-portfolio.mjs` verifies privacy gates, 30/30 public GitHub repository link coverage, Hero minimalism invariants, `JetBrains Mono` typography across the site, 18 full-viewport project spreads with non-blank artworks, Flat-Solid Versine UI invariants, `prefers-reduced-motion` pause, `0px` horizontal overflow across `1440×900`, `1024×768`, `768×1024`, `390×844`, and `320×568`, and captures desktop and mobile visual QA screenshots.
