import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("HeaderNav links only to existing home anchors, traps Tab focus, and avoids overflow reset on mount", () => {
  const nav = fs.readFileSync(path.join(root, "src/components/dom/HeaderNav.tsx"), "utf8");
  assert.equal(/href=["']\/projects["']/.test(nav), false, "must not link to non-existent /projects index");
  assert.match(nav, /#work/);
  assert.match(nav, /#contact/);
  assert.match(nav, /Escape/);
  assert.match(nav, /event\.key === "Tab"/);
  assert.equal(/if\s*\(!open\)\s*\{\s*document\.body\.style\.overflow\s*=/.test(nav), false, "must not reset body overflow on initial closed mount");
});

test("MagneticCursor guards against touch devices and reduced motion, and HeroFrame does not override custom cursor", () => {
  const cursor = fs.readFileSync(path.join(root, "src/components/dom/MagneticCursor.tsx"), "utf8");
  const heroFrame = fs.readFileSync(path.join(root, "src/components/dom/HeroFrame.tsx"), "utf8");
  const globalsCss = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
  assert.match(cursor, /pointer:\s*fine/);
  assert.match(cursor, /prefers-reduced-motion/);
  assert.equal(/cursor-grab/.test(heroFrame), false, "must not force native cursor-grab over custom magnetic cursor");
  assert.match(globalsCss, /\.has-custom-cursor\s+\[data-cursor\]/);
});

test("HeroPhysics defers Rapier Physics mount, loads linux-char.glb, and includes fluid distortion plane", () => {
  const hero = fs.readFileSync(path.join(root, "src/components/canvas/HeroPhysics.tsx"), "utf8");
  assert.equal(/resolution=\{256\}/.test(hero), false);
  assert.match(hero, /\/linux-char\.glb/);
  assert.match(hero, /ShaderMaterial|shaderMaterial/);
  assert.match(hero, /physicsReady|setTimeout|requestIdleCallback/);
});
