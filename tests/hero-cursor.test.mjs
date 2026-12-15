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

test("HeroFrame keeps headline on one line and HeroPhysics scales Tux larger, spawns inside viewport walls on narrow screens, and clamps yaw in useAfterPhysicsStep", async () => {
  const heroFrame = fs.readFileSync(
    path.join(root, "src/components/dom/HeroFrame.tsx"),
    "utf8"
  );
  const heroPhysics = fs.readFileSync(
    path.join(root, "src/components/canvas/HeroPhysics.tsx"),
    "utf8"
  );
  const math = await import(
    path.join(root, "src/components/canvas/heroPhysicsMath.ts")
  );

  assert.match(heroFrame, /whitespace-nowrap/);
  assert.match(heroFrame, /clamp\(2\.5rem,\s*7\.2vw,\s*6\.25rem\)/);

  assert.ok(math.TARGET_MODEL_SIZE >= 2.8, "TARGET_MODEL_SIZE must be >= 2.8");
  assert.ok(math.MAX_YAW_RAD <= 0.55, "MAX_YAW_RAD must stay <= 0.55 rad");
  assert.ok(math.MAX_BODY_YAW_RAD <= 0.78, "MAX_BODY_YAW_RAD must stay <= 0.78 rad");

  // Narrow portrait mobile viewport (e.g. 375x812 -> viewportWidth ~5.3)
  const narrowBounds = math.getHeroWallBounds(5.3, 6.24);
  const narrowX = math.getRestingHomeX(5.3);
  assert.ok(
    narrowX < narrowBounds.halfW - 1.0,
    `narrow resting X (${narrowX}) must spawn cleanly inside rightWall (${narrowBounds.halfW})`
  );
  assert.equal(math.getRestingHomeY(5.3), -0.45);

  // Desktop viewport (~15.3 world units)
  const desktopBounds = math.getHeroWallBounds(15.3, 6.24);
  const desktopX = math.getRestingHomeX(15.3);
  assert.ok(desktopX >= 3.4 && desktopX < desktopBounds.halfW - 1.0);
  assert.equal(math.getRestingHomeY(15.3), 0);

  // Drag yaw never accumulates past [-MAX_YAW_RAD, MAX_YAW_RAD]
  let yaw = 0;
  for (let i = 0; i < 20; i++) yaw = math.clampDragYaw(yaw, 5);
  assert.equal(yaw, math.MAX_YAW_RAD);
  for (let i = 0; i < 20; i++) yaw = math.clampDragYaw(yaw, -5);
  assert.equal(yaw, -math.MAX_YAW_RAD);

  // Body clamp zeros outward angular velocity on clamped axes
  const clampedOutward = math.clampEulerAndAngvel(
    { x: 0.1, y: 1.4, z: -0.9 },
    { x: 0.2, y: 4.5, z: -2.0 }
  );
  assert.equal(clampedOutward.clamped, true);
  assert.equal(clampedOutward.euler.y, math.MAX_BODY_YAW_RAD);
  assert.equal(clampedOutward.euler.z, -math.MAX_BODY_TILT_RAD);
  assert.equal(clampedOutward.angvel.y, 0);
  assert.equal(clampedOutward.angvel.z, 0);
  assert.equal(clampedOutward.angvel.x, 0.2);

  // Source wiring checks: no hardcoded REST_OFFSET_FALLBACK_X RigidBody spawn,
  // initial wall positions set on mount, and post-step clamp in useAfterPhysicsStep.
  assert.equal(/yaw\s*\+=\s*Math\.PI\s*\*\s*0\.5/.test(heroPhysics), false, "must not add 90deg click yaw spin");
  assert.equal(
    /<RigidBody[\s\S]*?position=\{\[REST_OFFSET_FALLBACK_X,\s*0,\s*0\]\}/.test(heroPhysics),
    false,
    "PhysicsLinuxHero must not hardcode REST_OFFSET_FALLBACK_X on mount"
  );
  assert.match(heroPhysics, /useThree/);
  assert.match(heroPhysics, /position=\{\[-initialBounds\.halfW,\s*0,\s*0\]\}/);
  assert.match(heroPhysics, /position=\{\[initialBounds\.halfW,\s*0,\s*0\]\}/);
  assert.match(heroPhysics, /useAfterPhysicsStep\([\s\S]*?setRotation/);
});
