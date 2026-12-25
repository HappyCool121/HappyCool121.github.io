# HappyCool121.github.io

Public portfolio landing page for **Imari (`@HappyCool121`)** — covering computer graphics & real-time shaders, spatial AI canvases, SwiftUI mobile products, and systems engineering.

## Architecture

- **Static Root-Ready for GitHub Pages:** Pure HTML, CSS, and vanilla ES modules (`index.html`, `.nojekyll`, `assets/`) requiring zero CI build step or external runtime CDN dependencies.
- **Centralized Profile Config:** Edit `assets/js/profile-config.js` (`social.xUrl`, `social.linkedinUrl`, `social.email`) to automatically render social links in the header and footer without modifying markup.
- **Single-Lease Two-Pass WebGL2 Fluted Glass:** Custom zero-dependency GLSL refraction engine (`assets/js/fluted-glass.js`) that pauses offscreen, on tab hide, and under `prefers-reduced-motion: reduce`.
- **Interactive Spatial Workshop Map & Project Index:** Drag-pan/zoom lineage canvas (`assets/js/lineage-canvas.js`) and searchable project catalog (`assets/data/projects.js`).

## Local Verification

```bash
npm install
npm run verify
```

`scripts/verify-portfolio.mjs` validates privacy gates, Flat-Solid Versine UI styling invariants, zero console/asset errors, zero horizontal overflow across `1440×900`, `1024×768`, `768×1024`, `390×844`, and `320×568`, single-lease WebGL2 lifecycle, interactive controls, and captures visual QA screenshots.
