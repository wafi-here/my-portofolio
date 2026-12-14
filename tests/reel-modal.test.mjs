import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("Task 4 components exist (KineticRibbon, PlayReelSection, ReelModal)", () => {
  for (const relPath of [
    "src/components/canvas/KineticRibbon.tsx",
    "src/components/dom/PlayReelSection.tsx",
    "src/components/dom/ReelModal.tsx",
  ]) {
    assert.equal(
      fs.existsSync(path.join(root, relPath)),
      true,
      `${relPath} should exist`
    );
  }
});

test("KineticRibbon uses scissor-safe TubeGeometry spline, ScrollTrigger, shader glow, and clean disposal", () => {
  const ribbon = fs.readFileSync(
    path.join(root, "src/components/canvas/KineticRibbon.tsx"),
    "utf8"
  );

  assert.match(ribbon, /CatmullRomCurve3/);
  assert.match(ribbon, /TubeGeometry/);
  assert.match(ribbon, /SceneView/);
  assert.match(ribbon, /SharedStudioLights/);
  assert.match(ribbon, /ScrollTrigger/);
  assert.match(ribbon, /ShaderMaterial|shaderMaterial/);
  assert.match(ribbon, /\.dispose\s*\(/);

  assert.equal(/EffectComposer/.test(ribbon), false, "must not use EffectComposer");
  assert.equal(/transmission\s*[:=]/.test(ribbon), false, "must not use transmission FBO");
  assert.equal(/resolution=\{256\}/.test(ribbon), false, "must not bake 256px PMREM Environment");
});

test("PlayReelSection renders editorial statement, OUR APPROACH anchor, KineticRibbon, and lazy PLAY REEL trigger", () => {
  const section = fs.readFileSync(
    path.join(root, "src/components/dom/PlayReelSection.tsx"),
    "utf8"
  );

  assert.match(section, /Engineering Built to Outlast Trends/);
  assert.match(section, /OUR APPROACH/);
  assert.match(section, /#capabilities/);
  assert.match(section, /KineticRibbon/);
  assert.match(section, /ReelModal/);
  assert.match(section, /data-cursor=["']play["']/);
  assert.match(section, /preload=["']none["']/);
  assert.match(section, /IntersectionObserver/);
  assert.match(section, /isInView/);
  assert.match(section, /\[ambientLoaded,\s*isInView,\s*reducedMotion\]/);
  assert.match(section, /\/(digital-inheritance|fdi-call)\.mp4/);
  assert.equal(
    /\/(hypertrack-pro|riyadhul-mubarokah)\.mp4/.test(section),
    false,
    "ambient background must not hardcode multi-MB video clips"
  );
});

test("ReelModal supports Escape, Tab trap, scroll lock, Play/Pause, Mute, Scrub, 8-clip selector, and Case Study navigation", () => {
  const modal = fs.readFileSync(
    path.join(root, "src/components/dom/ReelModal.tsx"),
    "utf8"
  );

  assert.match(modal, /role=["']dialog["']/);
  assert.match(modal, /aria-modal=["']true["']/);
  assert.match(modal, /Escape/);
  assert.match(modal, /Tab/);
  assert.match(modal, /prevOverflow/);
  assert.match(modal, /data-cursor=["']close["']/);
  assert.match(modal, /\/projects\//);
  assert.match(modal, /muted/);
  assert.match(modal, /currentTime/);
  assert.match(modal, /reelClips/);
  assert.equal(
    /if\s*\(!open\)\s*\{\s*document\.body\.style\.overflow\s*=/.test(modal),
    false,
    "must not reset body overflow on initial closed mount"
  );
});

test("all 8 MP4 screencasts in public/ are wired into project MDX metadata for the reel", () => {
  const publicMp4s = fs
    .readdirSync(path.join(root, "public"))
    .filter((file) => file.endsWith(".mp4"))
    .map((file) => `/${file}`)
    .sort();

  assert.equal(publicMp4s.length, 8, "expected 8 MP4 files in public/");

  const projectsDir = path.join(root, "src/content/projects");
  const mdxFiles = fs.readdirSync(projectsDir).filter((f) => f.endsWith(".mdx"));
  const referenced = new Set();

  for (const file of mdxFiles) {
    const src = fs.readFileSync(path.join(projectsDir, file), "utf8");
    const videoMatch = src.match(/video:\s*"([^"]+)"/);
    if (videoMatch?.[1]) referenced.add(videoMatch[1]);
    const clipsMatch = src.match(/reelClips:\s*\[([^\]]*)\]/s);
    if (clipsMatch?.[1]) {
      for (const m of clipsMatch[1].matchAll(/"([^"]+)"/g)) {
        referenced.add(m[1]);
      }
    }
  }

  for (const mp4 of publicMp4s) {
    assert.equal(referenced.has(mp4), true, `${mp4} must be referenced by project MDX metadata`);
  }
  assert.equal(referenced.has("/fdi-call.mp4"), true);
  assert.equal(referenced.has("/fdi-call-telegram-bot.mp4"), true);
});
