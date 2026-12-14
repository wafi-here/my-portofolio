import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const canvasDir = path.join(root, "src/components/canvas");
const sceneCanvasPath = path.join(canvasDir, "SceneCanvas.tsx");
const preloaderPath = path.join(root, "src/components/dom/Preloader.tsx");
const spatialTunnelPath = path.join(canvasDir, "SpatialTunnel.tsx");
const scopeAccordionPath = path.join(root, "src/components/dom/ScopeAccordion.tsx");
const homePagePath = path.join(root, "src/app/page.tsx");

test("SceneCanvas does not embed EffectComposer or multi-pass transmission FBOs", () => {
  const content = fs.readFileSync(sceneCanvasPath, "utf8");
  assert.equal(/EffectComposer/.test(content), false, "SceneCanvas must not use EffectComposer");
  assert.equal(/transmission\s*[:=]/.test(content), false, "SceneCanvas must not use transmission FBO");
  assert.equal(/resolution=\{256\}/.test(content), false, "SceneCanvas must not bake 256px PMREM Environment");
});

test("Preloader progresses independently of Drei useProgress blocking", () => {
  const preloader = fs.readFileSync(preloaderPath, "utf8");
  assert.equal(/useProgress/.test(preloader), false, "Preloader must not block on Drei useProgress");
});

test("SceneCanvas gates Canvas mount on ready && webglSupported instead of pre-detection mounted state", () => {
  const content = fs.readFileSync(sceneCanvasPath, "utf8");
  assert.match(
    content,
    /ready\s*&&\s*webglSupported/,
    "SceneCanvas must gate <Canvas> on ready && webglSupported"
  );
  assert.equal(
    /mounted\s*&&\s*webglSupported/.test(content),
    false,
    "SceneCanvas must not mount <Canvas> before WebGL detection completes"
  );
});

test("ScrollShowcase is deleted and all src/components/canvas/*.{ts,tsx} files avoid postprocessing, transmission, and 256px PMREM Environment", () => {
  assert.equal(
    fs.existsSync(path.join(canvasDir, "ScrollShowcase.tsx")),
    false,
    "ScrollShowcase.tsx must be deleted"
  );

  const canvasFiles = fs
    .readdirSync(canvasDir)
    .filter((file) => /\.(ts|tsx)$/.test(file))
    .sort();

  assert.ok(canvasFiles.length >= 4, "expected at least 4 canvas component files");

  for (const file of canvasFiles) {
    const content = fs.readFileSync(path.join(canvasDir, file), "utf8");
    assert.equal(
      /EffectComposer/.test(content),
      false,
      `${file} must not use EffectComposer`
    );
    assert.equal(
      /@react-three\/postprocessing/.test(content),
      false,
      `${file} must not import @react-three/postprocessing`
    );
    assert.equal(
      /transmission\s*[:=]/.test(content),
      false,
      `${file} must not use transmission FBO`
    );
    assert.equal(
      /resolution=\{256\}/.test(content),
      false,
      `${file} must not bake 256px PMREM Environment`
    );
  }
});

test("SpatialTunnel implements isolated 3-stage finale with additive glow, disposal, fallback, reducedMotion, and contact actions", () => {
  const tunnel = fs.readFileSync(spatialTunnelPath, "utf8");

  assert.match(tunnel, /AdditiveBlending/);
  assert.match(tunnel, /depthWrite:\s*false|depthWrite=\{false\}/);
  assert.match(tunnel, /\.dispose\s*\(/);
  assert.match(tunnel, /ScrollTrigger/);
  assert.match(tunnel, /\.kill\s*\(/);
  assert.match(tunnel, /fallback/);
  assert.match(tunnel, /reducedMotion/);
  assert.match(tunnel, /id\s*=\s*"contact"/);
  assert.match(tunnel, /Where Systems Engineering Meets Immersive Craft/);
  assert.match(tunnel, /Let&apos;s work together!|Let's work together!/);

  for (const badge of ["ZK", "RUST", "BASE L2", "LINUX", "EDGE AI", "NEXT.JS"]) {
    assert.equal(
      tunnel.includes(badge),
      true,
      `SpatialTunnel must include domain badge ${badge}`
    );
  }

  assert.match(tunnel, /mailto:wafiannafis767@gmail\.com/);
  assert.match(tunnel, /https:\/\/github\.com\/wafi-here/);
});

test("SpatialTunnel sticky viewport declares z-30+ above SceneCanvas z-20 Canvas without opaque background", () => {
  const sceneCanvas = fs.readFileSync(sceneCanvasPath, "utf8");
  const tunnel = fs.readFileSync(spatialTunnelPath, "utf8");

  const canvasLayerMatch = sceneCanvas.match(/fixed inset-0 z-(\d+)/);
  assert.ok(canvasLayerMatch, "SceneCanvas must declare fixed inset-0 z-* layer");
  const canvasZ = Number(canvasLayerMatch[1]);

  const stickyMatch = tunnel.match(/["']([^"']*sticky\s+top-0[^"']*)["']/);
  assert.ok(stickyMatch, "SpatialTunnel must render a sticky top-0 viewport wrapper");
  const stickyClasses = stickyMatch[1];

  const stickyZMatch = stickyClasses.match(/\bz-(?:\[(\d+)\]|(\d+))\b/);
  assert.ok(
    stickyZMatch,
    `SpatialTunnel sticky top-0 wrapper must declare an explicit z-index above z-${canvasZ}; got "${stickyClasses}"`
  );
  const stickyZ = Number(stickyZMatch[1] ?? stickyZMatch[2]);
  assert.ok(
    stickyZ > canvasZ,
    `SpatialTunnel sticky wrapper z-${stickyZ} must be greater than SceneCanvas Canvas z-${canvasZ}`
  );
  assert.equal(
    /\bbg-\[#0c0e14\]/.test(stickyClasses),
    false,
    "SpatialTunnel sticky wrapper must stay transparent so SceneCanvas WebGL renders behind HUD"
  );
});

test("ScopeAccordion renders light-surface hairline accordion with aria-expanded and cobalt rotation indicator", () => {
  const accordion = fs.readFileSync(scopeAccordionPath, "utf8");

  assert.match(accordion, /aria-expanded/);
  assert.match(accordion, /border-border/);
  assert.match(accordion, /#1a2ffb/);
  assert.match(accordion, /rotate-45/);
});

test("src/app/page.tsx assembles all 6 acts in order, uses GitHub description fallback, and includes Act 6 footer without /projects archive", () => {
  const page = fs.readFileSync(homePagePath, "utf8");

  assert.equal(
    /ScrollShowcase/.test(page),
    false,
    "page.tsx must not reference ScrollShowcase"
  );
  assert.equal(
    /No description provided\./.test(page),
    false,
    'page.tsx must not render "No description provided."'
  );
  assert.match(page, /Open-source repository on GitHub/);

  const jsxStart = page.indexOf("return (");
  assert.ok(jsxStart !== -1, "page.tsx must contain return (");
  const jsx = page.slice(jsxStart);

  const orderedTags = [
    "<HeaderNav",
    "<HeroFrame",
    "<PlayReelSection",
    "<ProjectGrid",
    "<ScopeAccordion",
    "<GitHubHeatmap",
    "<SpatialTunnel",
    "<footer",
  ];

  let prevIdx = -1;
  for (const tag of orderedTags) {
    const idx = jsx.indexOf(tag);
    assert.ok(idx > prevIdx, `Expected ${tag} after index ${prevIdx}, got ${idx}`);
    prevIdx = idx;
  }

  assert.match(jsx, /id="work"/);
  assert.match(jsx, /id="capabilities"/);
  assert.match(jsx, /id="activity"/);
  assert.match(jsx, /SMKN 1 Cimahi/);
  assert.match(jsx, /Sistem Informasi Jaringan dan Aplikasi/);
  assert.match(jsx, /2025 to Present/);
  assert.match(jsx, /Cimahi, West Java, Indonesia/);
  assert.match(jsx, /mailto:wafiannafis767@gmail\.com/);
  assert.match(jsx, /https:\/\/github\.com\/wafi-here/);
  assert.match(jsx, /KEEP SCROLLING TO EXPLORE/);
  assert.match(jsx, /Back to top/);
  assert.match(jsx, /\/projects\/\$\{/);
  assert.match(jsx, /\/#work/);

  assert.equal(
    fs.existsSync(path.join(root, "src/app/projects/page.tsx")),
    false,
    "standalone /projects archive page must not exist"
  );
});
