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

const playReelSectionPath = path.join(root, "src/components/dom/PlayReelSection.tsx");

test("SceneCanvas does not embed EffectComposer or multi-pass transmission FBOs", () => {
  const content = fs.readFileSync(sceneCanvasPath, "utf8");
  assert.equal(/EffectComposer/.test(content), false, "SceneCanvas must not use EffectComposer");
  assert.equal(/\btransmission\b/.test(content), false, "SceneCanvas must not use transmission FBO");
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
      /\btransmission\b/.test(content),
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
  assert.match(tunnel, /\/linux-char\.glb/);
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

function assertNoTrappingStackingContext(classText, label) {
  assert.equal(
    /\bz-(?:\[\d+\]|\d+)\b/.test(classText),
    false,
    `${label} must not introduce a z-* stacking context (${classText})`
  );
  assert.equal(
    /\b(?:sticky|fixed|isolate)\b/.test(classText),
    false,
    `${label} must not introduce sticky/fixed/isolate positioning (${classText})`
  );
  assert.equal(
    /\bopacity-(?!100\b)\d+/.test(classText),
    false,
    `${label} must not introduce partial opacity stacking context (${classText})`
  );
  assert.equal(
    /\b(?:translate-|scale-|rotate-)/.test(classText),
    false,
    `${label} must not introduce CSS transform stacking context (${classText})`
  );
}

test("SpatialTunnel viewport wrappers layer above SceneCanvas z-20 Canvas without opaque bg or ancestor traps", () => {
  const sceneCanvas = fs.readFileSync(sceneCanvasPath, "utf8");
  const tunnel = fs.readFileSync(spatialTunnelPath, "utf8");
  const page = fs.readFileSync(homePagePath, "utf8");

  const canvasLayerMatch = sceneCanvas.match(/fixed inset-0 z-(\d+)/);
  assert.ok(canvasLayerMatch, "SceneCanvas must declare fixed inset-0 z-* layer");
  const canvasZ = Number(canvasLayerMatch[1]);

  // Verify reducedMotion & !reducedMotion viewport wrapper branches directly inside <section ref={sectionRef}>
  const viewportBranchesMatch = tunnel.match(
    /<section\s+ref=\{sectionRef\}[\s\S]*?>\s*<div\s+className=\{\s*reducedMotion\s*\?\s*"([^"]+)"\s*:\s*"([^"]+)"/
  );
  assert.ok(
    viewportBranchesMatch,
    "SpatialTunnel must declare explicit reducedMotion / !reducedMotion viewport wrapper classes inside <section>"
  );
  const [, reducedClasses, stickyClasses] = viewportBranchesMatch;

  assert.match(stickyClasses, /\bsticky\s+top-0\b/);
  for (const [branchName, classes] of [
    ["reducedMotion", reducedClasses],
    ["sticky !reducedMotion", stickyClasses],
  ]) {
    const zMatch = classes.match(/\bz-(?:\[(\d+)\]|(\d+))\b/);
    assert.ok(
      zMatch,
      `SpatialTunnel ${branchName} wrapper must declare an explicit z-index above z-${canvasZ}; got "${classes}"`
    );
    const branchZ = Number(zMatch[1] ?? zMatch[2]);
    assert.ok(
      branchZ >= 30 && branchZ > canvasZ,
      `SpatialTunnel ${branchName} wrapper z-${branchZ} must be >= 30 and above SceneCanvas Canvas z-${canvasZ}`
    );
    assert.equal(
      /\bbg-(?!transparent\b)\S+/.test(classes),
      false,
      `SpatialTunnel ${branchName} wrapper must have no opaque bg-* class (${classes})`
    );
  }

  // Verify ancestor wrappers around <Canvas> and <SpatialTunnel> do not trap stacking below z-30
  const containerMatch = sceneCanvas.match(
    /<div[\s\S]*?ref=\{containerRef\}[\s\S]*?className=\{`([^`]+)`\}/
  );
  assert.ok(containerMatch, "SceneCanvas must render containerRef wrapper");
  assertNoTrappingStackingContext(containerMatch[1], "SceneCanvas containerRef");

  const topMatch = page.match(/<div\s+id="top"\s+className="([^"]+)"/);
  assert.ok(topMatch, 'page.tsx must render <div id="top" className="...">');
  assertNoTrappingStackingContext(topMatch[1], "page.tsx #top wrapper");

  const mainMatch = page.match(/<main\s+className="([^"]+)"/);
  assert.ok(mainMatch, 'page.tsx must render <main className="...">');
  assertNoTrappingStackingContext(mainMatch[1], "page.tsx <main> wrapper");

  const tunnelSectionMatch = tunnel.match(
    /<section\s+ref=\{sectionRef\}[\s\S]*?className=\{`([\s\S]*?)`\}/
  );
  assert.ok(tunnelSectionMatch, "SpatialTunnel must render <section ref={sectionRef}>");
  assertNoTrappingStackingContext(tunnelSectionMatch[1], "SpatialTunnel <section>");

  const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
  assert.match(layout, /<SceneCanvas>\{children\}<\/SceneCanvas>/);
  assert.match(page, /<SpatialTunnel\s*\/>/);
});

test("PlayReelSection foreground copy layers at z-30 strictly above SceneCanvas z-20 Canvas without trapping KineticRibbon", () => {
  const sceneCanvas = fs.readFileSync(sceneCanvasPath, "utf8");
  const playReel = fs.readFileSync(playReelSectionPath, "utf8");

  const canvasLayerMatch = sceneCanvas.match(/fixed inset-0 z-(\d+)/);
  assert.ok(canvasLayerMatch, "SceneCanvas must declare fixed inset-0 z-* layer");
  const canvasZ = Number(canvasLayerMatch[1]);

  const sectionMatch = playReel.match(/<section[\s\S]*?className="([^"]+)"/);
  assert.ok(sectionMatch, "PlayReelSection must render <section className=...>");
  assertNoTrappingStackingContext(sectionMatch[1], "PlayReelSection <section>");

  const cardMatch = playReel.match(/className="([^"]*bg-\[#f4f7fb\][^"]*)"/);
  assert.ok(cardMatch, "PlayReelSection must render light #f4f7fb card wrapper");
  assertNoTrappingStackingContext(cardMatch[1], "PlayReelSection #f4f7fb card");

  const foregroundMatch = playReel.match(
    /className="([^"]*grid grid-cols-1 gap-8[^"]*)"/
  );
  assert.ok(foregroundMatch, "PlayReelSection must render foreground grid wrapper");

  const zMatch = foregroundMatch[1].match(/\bz-(?:\[(\d+)\]|(\d+))\b/);
  assert.ok(
    zMatch,
    `PlayReelSection foreground wrapper must declare explicit z-* above z-${canvasZ}; got "${foregroundMatch[1]}"`
  );
  const fgZ = Number(zMatch[1] ?? zMatch[2]);
  assert.ok(
    fgZ >= 30 && fgZ > canvasZ,
    `PlayReelSection foreground z-${fgZ} must be >= 30 and above SceneCanvas Canvas z-${canvasZ}`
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
