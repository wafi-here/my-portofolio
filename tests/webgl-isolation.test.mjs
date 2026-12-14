import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sceneCanvasPath = path.join(root, "src/components/canvas/SceneCanvas.tsx");
const preloaderPath = path.join(root, "src/components/dom/Preloader.tsx");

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
