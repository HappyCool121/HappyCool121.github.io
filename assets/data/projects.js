/**
 * 18 Curated Single-Page Portfolio Spreads for Imari (@HappyCool121).
 *
 * Covers selected private flagships (high-level canonical public copy only)
 * and all 30 verified public GitHub repositories across HappyCool121 (28,
 * excluding HappyCool121.github.io) and adrouter (2), arranged as 18 pure
 * one-page-one-project gallery spreads.
 */

export const PROJECTS = Object.freeze([
  {
    index: '01',
    id: 'slarp',
    tickerLabel: 'slarp',
    title: 'slarp',
    essence:
      'iOS 17+ video-to-knowledge app turning saved clips into Heard / Read / Saw timestamped citations, tasks, and Ask Slarpy answers.',
    meta: 'ios 17+ · swiftui · share extension · live beta',
    layout: 'wide',
    artwork: 'slarp',
    links: [
      { label: 'live', url: 'https://slarp.adrouter.co', primary: true },
    ],
  },
  {
    index: '02',
    id: 'fluted-glass',
    tickerLabel: 'fluted glass',
    title: 'fluted glass',
    essence:
      'Two-pass GLSL optical refraction studio pairing animated pastel waves with curved glass reeds, Snell dispersion, and 4D sine fields.',
    meta: 'glsl · webgl2 · three.js · webcodecs',
    layout: 'right',
    artwork: 'fluted-glass',
    links: [
      { label: 'live', url: 'https://happycool121.github.io/Fluted-Glass-Shader-Showcase/', primary: true },
      { label: 'github', url: 'https://github.com/HappyCool121/Fluted-Glass-Shader-Showcase' },
      { label: '4d sine', url: 'https://github.com/HappyCool121/swaptube-4d-sine-colab' },
    ],
  },
  {
    index: '03',
    id: 'iris',
    tickerLabel: 'iris',
    title: 'iris',
    essence:
      'Real-time Apple Silicon Metal-cpp black-hole raytracer integrating Schwarzschild null geodesics via RK4 compute kernels at ~70 fps.',
    meta: 'c++ · metal-cpp · rk4 geodesics · macos',
    layout: 'left',
    artwork: 'iris',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/Iris', primary: true },
      { label: 'v1', url: 'https://github.com/HappyCool121/blackholeRendererv1' },
      { label: 'v2', url: 'https://github.com/HappyCool121/renderenginev2' },
      { label: 'v4', url: 'https://github.com/HappyCool121/blackholev4' },
    ],
  },
  {
    index: '04',
    id: 'canvas',
    tickerLabel: 'canvas',
    title: 'canvas',
    essence:
      'Local-first and multiplayer spatial conversation tree for branching AI chats sideways and downward across ~30 providers.',
    meta: 'typescript · spatial graph · multiplayer · live',
    layout: 'right',
    artwork: 'canvas',
    links: [
      { label: 'live', url: 'https://canvas.adrouter.co', primary: true },
      { label: 'github', url: 'https://github.com/HappyCool121/canvas' },
    ],
  },
  {
    index: '05',
    id: 'design-canvas',
    tickerLabel: 'design canvas',
    title: 'design canvas',
    essence:
      'Infinite DOM canvas and native Orca sidebar plugin uniting human design reviews with pin-annotated MCP visual grounding.',
    meta: 'typescript · mcp · focus sessions · orca plugin',
    layout: 'left',
    artwork: 'design-canvas',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/design-canvas', primary: true },
      { label: 'orca plugin', url: 'https://github.com/HappyCool121/orca-design-canvas' },
    ],
  },
  {
    index: '06',
    id: 'mur',
    tickerLabel: 'mur',
    title: 'mur',
    essence:
      'Declarative browser-based Mobile UI Renderer projecting SwiftUI and Jetpack Compose manifests inside accurate iOS and Android viewports.',
    meta: 'typescript · swiftui & compose simulator · private preview',
    layout: 'right',
    artwork: 'mur',
    statusNote: 'private preview',
    links: [],
  },
  {
    index: '07',
    id: 'adrouter',
    tickerLabel: 'adrouter',
    title: 'adrouter',
    essence:
      'Sponsored-compute AI gateway offsetting agent inference costs through disclosed placements strictly isolated outside model and tool context.',
    meta: 'typescript · inference routing · isolated display channel',
    layout: 'wide',
    artwork: 'adrouter',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/launchpad-submission-', primary: true },
      { label: 'sdk', url: 'https://github.com/adrouter/browser-sdk' },
      { label: 'collector', url: 'https://github.com/adrouter/agent-collector' },
      { label: 'opencode', url: 'https://github.com/HappyCool121/adrouter-opencode' },
      { label: 'opc', url: 'https://github.com/HappyCool121/AdRouter_OPC' },
      { label: 'qoder', url: 'https://github.com/HappyCool121/qoder-hackathon-submission' },
    ],
  },
  {
    index: '08',
    id: 'chat-on-steroids',
    tickerLabel: 'chat on steroids',
    title: 'chat on steroids',
    essence:
      'Cross-platform local MCP bridge, Chrome integration, and durable multi-agent workflow controls built around ChatGPT.',
    meta: 'typescript · local mcp · chrome bridge',
    layout: 'left',
    artwork: 'chat-on-steroids',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/chat-on-steroids', primary: true },
    ],
  },
  {
    index: '09',
    id: 'audio-mixing',
    tickerLabel: 'audio mixing',
    title: 'audio mixing',
    essence:
      'Dual-deck Web Audio mixer and Python Rubber Band R3 DSP workbench with 10-band EQ, slowed reverb, and a live lyric studio.',
    meta: 'javascript · python · rubber band r3 · web audio',
    layout: 'wide',
    artwork: 'audio-mixing',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/audio-mixing', primary: true },
    ],
  },
  {
    index: '10',
    id: 'swapmemaybe',
    tickerLabel: 'swapmemaybe',
    title: 'swapmemaybe',
    essence:
      'Garment-masked delayed OBS streaming client powered by a persistent Wan2.1 VACE ComfyUI worker with RIFE interpolation.',
    meta: 'python · wan2.1 vace · rife · obs',
    layout: 'right',
    artwork: 'swapmemaybe',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/SwapMeMaybe', primary: true },
    ],
  },
  {
    index: '11',
    id: 'patchpilot',
    tickerLabel: 'patchpilot',
    title: 'patchpilot',
    essence:
      'Autonomous code-repair pipeline combining isolated Daytona sandboxes and Neo4j dependency graphs gated by deterministic tests.',
    meta: 'python · daytona · neo4j · test-gated repair',
    layout: 'left',
    artwork: 'patchpilot',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/patchpilot', primary: true },
    ],
  },
  {
    index: '12',
    id: 'houruth',
    tickerLabel: 'houruth',
    title: 'houruth',
    essence:
      'Operational supply-chain risk listener mapping bounded public events onto supplier, route, and insurance exposure graphs.',
    meta: 'python · risk exposure graph · deterministic scoring',
    layout: 'right',
    artwork: 'houruth',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/houruth', primary: true },
    ],
  },
  {
    index: '13',
    id: 'convergecart',
    tickerLabel: 'convergecart',
    title: 'convergecart',
    essence:
      'Dual-track Buying and Browsing conversational shopping router over calibrated retrieval achieving 1.000 Hit@10 at TikTok TechJam.',
    meta: 'python · calibrated retrieval · intent routing',
    layout: 'wide',
    artwork: 'convergecart',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/tiktoktechjam2026-track4', primary: true },
      { label: '2025 ref', url: 'https://github.com/HappyCool121/techjam2025ref' },
    ],
  },
  {
    index: '14',
    id: 'clinicpass',
    tickerLabel: 'clinicpass',
    title: 'clinicpass',
    essence:
      'Deterministic 11-rule primary-care clinic eligibility engine with field-cited document extraction and audited staff review.',
    meta: 'python · 11-rule engine · hack for health',
    layout: 'left',
    artwork: 'clinicpass',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/hackforhealth', primary: true },
    ],
  },
  {
    index: '15',
    id: 'mh1201',
    tickerLabel: 'mh1201',
    title: 'mh1201 linear algebra ii',
    essence:
      '220-page student-compiled LaTeX textbook and printable cheat sheet for NTU Linear Algebra II (credited to Assoc. Prof. Han Mao Kiah & SPMS).',
    meta: 'latex · sympy · 220 pages · web reader',
    layout: 'right',
    artwork: 'mh1201',
    links: [
      { label: 'live', url: 'https://happycool121.github.io/mh1201-textbook/', primary: true },
      { label: 'github', url: 'https://github.com/HappyCool121/mh1201-textbook' },
    ],
  },
  {
    index: '16',
    id: 'orbit-core',
    tickerLabel: 'orbit core',
    title: 'orbit core',
    essence:
      'Teaching-week-aware NTU timetable constraint optimizer and browser PDF parser alongside an automated Wooclap poll watcher.',
    meta: 'typescript · constraint solver · playwright',
    layout: 'left',
    artwork: 'orbit-core',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/ntu-planner-core', primary: true },
      { label: 'wooclap', url: 'https://github.com/HappyCool121/ntulearn-wooclap-monitor' },
    ],
  },
  {
    index: '17',
    id: 'oanda-mcp',
    tickerLabel: 'oanda mcp',
    title: 'oanda mcp',
    essence:
      'Practice-first FastMCP server and price-alert listener for OANDA v20 paired with Python backtesting and Sierra Chart C++ studies.',
    meta: 'python · c++ · fastmcp · oanda v20 · acsil',
    layout: 'wide',
    artwork: 'oanda-mcp',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/oanda-mcp', primary: true },
      { label: 'backtesting', url: 'https://github.com/HappyCool121/BacktestingPythonv1' },
      { label: 'scstudies', url: 'https://github.com/HappyCool121/scStudiesv1.00' },
    ],
  },
  {
    index: '18',
    id: 'hearthside',
    tickerLabel: 'hearthside',
    title: 'hearthside chat',
    essence:
      'Lightweight standalone character conversation interface running on React and Cloudflare Pages edge functions.',
    meta: 'typescript · react · cloudflare pages',
    layout: 'center',
    artwork: 'hearthside',
    links: [
      { label: 'github', url: 'https://github.com/HappyCool121/hearthside-chat', primary: true },
    ],
  },
]);
