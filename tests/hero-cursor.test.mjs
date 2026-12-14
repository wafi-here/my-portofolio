import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("HeaderNav links only to existing home anchors and handles Escape", () => {
  const nav = fs.readFileSync(path.join(root, "src/components/dom/HeaderNav.tsx"), "utf8");
  assert.equal(/href=["']\/projects["']/.test(nav), false, "must not link to non-existent /projects index");
  assert.match(nav, /#work/);
  assert.match(nav, /#contact/);
  assert.match(nav, /Escape/);
});

test("MagneticCursor guards against touch devices and reduced motion", () => {
  const cursor = fs.readFileSync(path.join(root, "src/components/dom/MagneticCursor.tsx"), "utf8");
  assert.match(cursor, /pointer:\s*fine/);
  assert.match(cursor, /prefers-reduced-motion/);
});

test("HeroPhysics defers Rapier Physics mount and includes fluid distortion plane", () => {
  const hero = fs.readFileSync(path.join(root, "src/components/canvas/HeroPhysics.tsx"), "utf8");
  assert.equal(/resolution=\{256\}/.test(hero), false);
  assert.match(hero, /ShaderMaterial|shaderMaterial/);
  assert.match(hero, /physicsReady|setTimeout|requestIdleCallback/);
});
