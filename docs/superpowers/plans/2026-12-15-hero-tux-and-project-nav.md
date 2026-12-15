# Hero Tux Framing & Project Navigation Redirect Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scale the hero 3D Tux model larger, keep it resting cleanly beside the single-line `"Wafi Annafis"` headline without ever turning its back, and fix the `/projects/[slug]` back-navigation redirect loop under Next.js 16 `<Activity>`.

**Architecture:** Two focused, independent updates: (1) adjust `HeroFrame` typography scale/wrapping and `HeroPhysics` model size, collider bounds, resting X offset, and bounded yaw spring/clamp around `+Z`; (2) reset `ProjectGrid` transition state, `CaseStudyOverlay` GSAP curtain state, and `HeaderNav` drawer state on navigation and `<Activity>` hide via `useLayoutEffect` cleanups per `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`.

**Tech Stack:** Next.js `16.5.1` (`cacheComponents: true`), React `19.3.1`, TypeScript `5`, `@react-three/fiber`, `@react-three/rapier`, `three`, `gsap`, `node:test`.

**Spec:** [2026-12-15-hero-tux-and-project-nav-design.md](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/docs/superpowers/specs/2026-12-15-hero-tux-and-project-nav-design.md)

## Global Constraints

- Next.js `16.5.1` with `cacheComponents: true` and `partialPrefetching: true` must remain enabled in `next.config.ts`.
- Keep all existing invariants in `tests/hero-cursor.test.mjs`, `tests/project-grid.test.mjs`, and `tests/webgl-isolation.test.mjs` passing (no `EffectComposer`, no `transmission` FBO, deferred Rapier mount, `usePathname` and modified-click safety).
- Never accumulate unbounded `yaw` on pointer clicks/drags or let Rapier torque spin Tux past `±50°` around `Y`.
- Never rely solely on `window.pageshow` to reset React state across Next.js `<Activity>` client-side navigations.

## Review Focus

- Repeatedly clicking or dragging across the hero must not accumulate `yaw` past `[-0.55, 0.55]` rad or add `Math.PI * 0.5` on click.
- Hard throws and `PointerRepulsor` collisions must clamp the Rapier `RigidBody` `Y` Euler rotation within `±0.78` rad (`~±45°`) so Tux never turns his back.
- Narrow viewports (`viewportWidth < 6`) must offset Tux cleanly below/right inside expanded `HeroViewportWalls` so the larger model stays visible and clear of `"Wafi Annafis"`.
- Navigating `/#work` -> `/projects/[slug]` -> **Back to work** (`/#work`) or `HeaderNav` links must clear `transitionState` and reset `CaseStudyOverlay` via `useLayoutEffect` so `/` never auto-redirects back to `/projects/[slug]`.
- Modified clicks (Cmd/Ctrl/Shift/Alt/middle) on `ProjectVideoCard` continue to bypass `CaseStudyOverlay`, and `HeaderNav` resets `open` to `false` on `<Activity>` hide.

---

### Task 1: Hero Framing & Larger Front-Facing Tux

**Files:**
- Modify: `src/components/dom/HeroFrame.tsx:46-54`
- Modify: `src/components/canvas/HeroPhysics.tsx:28-31,226-235,249-310,316-445,482-606`
- Test: `tests/hero-cursor.test.mjs`

**Interfaces:**
- `HeroFrame` (`src/components/dom/HeroFrame.tsx`): keeps `export function HeroFrame({ totalContributions }: { totalContributions: number }): React.JSX.Element`
- `HeroPhysics` (`src/components/canvas/HeroPhysics.tsx`): keeps `export function HeroPhysics({ className }: HeroPhysicsProps): React.JSX.Element` and `export function HeroPhysicsScene()`

- [ ] **Step 1: Write the failing test in `tests/hero-cursor.test.mjs`**

Add a new test block to `tests/hero-cursor.test.mjs` asserting the single-line headline framing, larger `TARGET_MODEL_SIZE`, shifted resting X offset, absence of `+ Math.PI * 0.5` click spin, and bounded front-facing yaw clamp:

```js
test("HeroFrame keeps headline on one line and HeroPhysics scales Tux larger, places resting X beside name, and clamps yaw front-facing", () => {
  const heroFrame = fs.readFileSync(
    path.join(root, "src/components/dom/HeroFrame.tsx"),
    "utf8"
  );
  const heroPhysics = fs.readFileSync(
    path.join(root, "src/components/canvas/HeroPhysics.tsx"),
    "utf8"
  );

  assert.match(heroFrame, /whitespace-nowrap/);
  assert.match(heroFrame, /clamp\(2\.5rem,\s*7\.2vw,\s*6\.25rem\)/);

  const sizeMatch = heroPhysics.match(/const TARGET_MODEL_SIZE\s*=\s*([0-9.]+)/);
  assert.ok(sizeMatch && Number(sizeMatch[1]) >= 2.8, "TARGET_MODEL_SIZE must be scaled up (>= 2.8)");

  const offsetMatch = heroPhysics.match(/const REST_OFFSET_FALLBACK_X\s*=\s*([0-9.]+)/);
  assert.ok(offsetMatch && Number(offsetMatch[1]) >= 3.2, "REST_OFFSET_FALLBACK_X must sit clear right of headline");

  assert.equal(/yaw\s*\+=\s*Math\.PI\s*\*\s*0\.5/.test(heroPhysics), false, "must not add 90deg click yaw spin");
  assert.match(heroPhysics, /MAX_YAW_RAD/);
  assert.match(heroPhysics, /MAX_BODY_YAW_RAD/);
  assert.match(heroPhysics, /setRotation/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/hero-cursor.test.mjs`
Expected: FAIL on `HeroFrame keeps headline on one line and HeroPhysics scales Tux larger...`

- [ ] **Step 3: Update `HeroFrame.tsx` headline layout (`src/components/dom/HeroFrame.tsx:46-54`)**

Update the `<h1>` inside `HeroFrame.tsx` to remove the `10ch` wrap constraint on `sm+` and scale the font slightly down so `"Wafi Annafis"` stays on one line on the left with open space on the right:
- Classes: `"font-bold leading-[0.94] tracking-[-0.045em] text-[#0e1015] sm:whitespace-nowrap"`
- `style={{ fontSize: "clamp(2.5rem, 7.2vw, 6.25rem)" }}`

- [ ] **Step 4: Update `HeroPhysics.tsx` size, resting offset, and front-facing yaw clamp (`src/components/canvas/HeroPhysics.tsx`)**

Update `HeroPhysics.tsx` with these exact constants and behaviors:
- Constants:
  - `const TARGET_MODEL_SIZE = 2.95;`
  - `const REST_OFFSET_FALLBACK_X = 3.45;`
  - `const MAX_YAW_RAD = 0.55;`
  - `const MAX_BODY_YAW_RAD = 0.78;`
- `StaticPlaceholderSculpture`: update capsule geometry to `args={[0.74, 1.07, 16, 24]}` at `[REST_OFFSET_FALLBACK_X, 0, 0]`.
- `getRestingHomeX(viewportWidth: number): number`:
  - When `viewportWidth < 6`: `return THREE.MathUtils.clamp(viewportWidth * 0.2, 0.75, 1.65);`
  - Otherwise: `return THREE.MathUtils.clamp(viewportWidth * 0.28, 2.2, 4.1);`
- `StaticLinuxHero`:
  - `homeY`: `state.viewport.width < 6 ? -0.45 : 0`
  - When `!throwStateRef.current.dragging && !reducedMotion`, decay `throwStateRef.current.yaw` and `throwStateRef.current.pitch` smoothly toward `0`, and clamp `group.rotation.y` target within `[-MAX_BODY_YAW_RAD, MAX_BODY_YAW_RAD]`.
- `HeroViewportWalls`:
  - Expand `halfW = Math.max(2.5, viewport.width / 2) + 0.65` and `halfH = Math.max(2, viewport.height / 2) + 0.65`, and move Z depth walls to `z = -3` and `z = 3` so the larger Tux stays cleanly inside bounds.
- `PhysicsLinuxHero`:
  - Update `<CapsuleCollider args={[0.74, 0.83]} />`.
  - Use `homeY = state.viewport.width < 6 ? -0.45 : 0`.
  - Reuse `useMemo` scratch `THREE.Quaternion` and `THREE.Euler` instances in `useFrame` (avoiding per-frame allocations).
  - When `!throwState.dragging`, decay `throwState.yaw` and `throwState.pitch` toward `0` (`lerp(..., 0, 1 - Math.exp(-dt * 4))`).
  - After reading `rot = api.rotation()`, convert `currentQuat` to `currentEuler` (`"YXZ"`). If `Math.abs(currentEuler.y) > MAX_BODY_YAW_RAD` or `Math.abs(currentEuler.x) > 0.65` or `Math.abs(currentEuler.z) > 0.65`, clamp `x` to `[-0.65, 0.65]`, `y` to `[-MAX_BODY_YAW_RAD, MAX_BODY_YAW_RAD]`, `z` to `[-0.65, 0.65]`, call `api.setRotation(clampedQuat, true)` and damp angular velocity (`api.setAngvel({ x: av.x * 0.4, y: av.y * 0.2, z: av.z * 0.4 }, true)`).
  - Clamp `targetEuler.y` within `[-MAX_YAW_RAD - 0.2, MAX_YAW_RAD + 0.2]` so Tux always looks forward (`+Z`).
- `HeroPhysicsScene`:
  - Initial `throwStateRef`: `yaw: -0.12`, `pitch: 0.04`.
  - `handlePointerMove`: `state.yaw = THREE.MathUtils.clamp(state.yaw + dx * 0.18, -MAX_YAW_RAD, MAX_YAW_RAD);`
  - `releaseThrow` (`wasClick`): remove `state.yaw += Math.PI * 0.5`; apply a playful hop and subtle wobble (`api.applyImpulse({ x: -1.8, y: 6.2, z: 0.3 }, true)` and `api.applyTorqueImpulse({ x: 0.4, y: 1.4, z: -0.6 }, true)`).

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test tests/hero-cursor.test.mjs tests/webgl-isolation.test.mjs`
Expected: PASS (all tests in both files pass)

- [ ] **Step 6: Commit Task 1**

```bash
git add src/components/dom/HeroFrame.tsx src/components/canvas/HeroPhysics.tsx tests/hero-cursor.test.mjs
git commit -m "fix(hero): enlarge Tux beside single-line headline and lock front-facing yaw"
```

---

### Task 2: Fix `/projects/[slug]` Navigation Redirect Loop Under `<Activity>`

**Files:**
- Modify: `src/components/dom/ProjectGrid.tsx:1-66`
- Modify: `src/components/dom/CaseStudyOverlay.tsx:1-60`
- Modify: `src/components/dom/HeaderNav.tsx:1-90`
- Test: `tests/project-grid.test.mjs`

**Interfaces:**
- `ProjectGrid` (`src/components/dom/ProjectGrid.tsx`): keeps `export function ProjectGrid({ projects }: ProjectGridProps): React.JSX.Element`
- `CaseStudyOverlay` (`src/components/dom/CaseStudyOverlay.tsx`): keeps `export function CaseStudyOverlay({ project, onCovered }: CaseStudyOverlayProps): React.JSX.Element`
- `HeaderNav` (`src/components/dom/HeaderNav.tsx`): keeps `export function HeaderNav(): React.JSX.Element`

- [ ] **Step 1: Write the failing test in `tests/project-grid.test.mjs`**

Add a test in `tests/project-grid.test.mjs` verifying that `ProjectGrid`, `CaseStudyOverlay`, and `HeaderNav` reset transient navigation state via `useLayoutEffect` cleanup on Next.js `<Activity>` hide and guard `handleCovered` against duplicate navigations:

```js
test("ProjectGrid, CaseStudyOverlay, and HeaderNav reset transient state on navigation and Next.js Activity hide", () => {
  const grid = fs.readFileSync(
    path.join(root, "src/components/dom/ProjectGrid.tsx"),
    "utf8"
  );
  const overlay = fs.readFileSync(
    path.join(root, "src/components/dom/CaseStudyOverlay.tsx"),
    "utf8"
  );
  const nav = fs.readFileSync(
    path.join(root, "src/components/dom/HeaderNav.tsx"),
    "utf8"
  );

  assert.match(grid, /useLayoutEffect/);
  assert.match(grid, /useLayoutEffect\([\s\S]*setTransitionState\(null\)/);
  assert.match(grid, /navigatedRef/);
  assert.match(overlay, /useLayoutEffect/);
  assert.match(overlay, /yPercent:\s*100/);
  assert.match(nav, /useLayoutEffect/);
  assert.match(nav, /setOpen\(false\)/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/project-grid.test.mjs`
Expected: FAIL on `ProjectGrid, CaseStudyOverlay, and HeaderNav reset transient state on navigation and Next.js Activity hide`

- [ ] **Step 3: Reset `transitionState` on `<Activity>` hide & guard `handleCovered` in `ProjectGrid.tsx` (`src/components/dom/ProjectGrid.tsx`)**

- Import `useLayoutEffect` and `useRef` from `"react"`.
- Track `const navigatedRef = useRef(false);` (reset to `false` on `handleNavigate`, `pageshow`, `safetyReset`, and in `useLayoutEffect` cleanup) and guard `handleCovered` (`if (navigatedRef.current) return; navigatedRef.current = true;`) before calling `router.push(`/projects/${project.slug}`)`, keeping the dark curtain covering `/` until the route transition completes with zero flash.
- Add `useLayoutEffect(() => () => { navigatedRef.current = false; setTransitionState(null); }, []);` so Next.js 16 `<Activity mode="hidden">` resets `transitionState` as `/` hides, preventing replay when returning from `/projects/[slug]`.

- [ ] **Step 4: Reset curtain & drawer state on `<Activity>` hide in `CaseStudyOverlay.tsx` and `HeaderNav.tsx`**

- In `src/components/dom/CaseStudyOverlay.tsx`: import `useLayoutEffect` from `"react"`, and add a `useLayoutEffect` cleanup that kills GSAP tweens on `curtainRef.current` and calls `gsap.set(curtain, { yPercent: 100 })` on hide/unmount.
- In `src/components/dom/HeaderNav.tsx`: import `useLayoutEffect` from `"react"`, and add `useLayoutEffect(() => () => { setOpen(false); }, []);` so the full-screen drawer never remains open across `<Activity>` transitions.

- [ ] **Step 5: Run all tests, lint, and Next.js production build**

Run: `node --test tests/*.test.mjs`
Expected: PASS (all test files pass, 0 failures)

Run: `npm run lint`
Expected: Exit code 0 with no ESLint errors

Run: `npm run build`
Expected: Exit code 0 with clean production build under `cacheComponents: true`

- [ ] **Step 6: Commit Task 2**

```bash
git add src/components/dom/ProjectGrid.tsx src/components/dom/CaseStudyOverlay.tsx src/components/dom/HeaderNav.tsx tests/project-grid.test.mjs
git commit -m "fix(nav): clear case-study transition state across Next.js Activity hide/show"
```
