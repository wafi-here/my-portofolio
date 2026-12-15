# Hero Tux Framing & Project Navigation Redirect Fix

**Date:** 2026-12-15
**Size:** Small change
**Selected Approaches:** Approach A for both (Bounded yaw spring + single-line hero clearance; Activity-safe transition state reset)

---

## 1. Intent & Why

Two UX issues affect the portfolio's first impression and core navigation loop:
1. **Hero Tux size, resting placement, and orientation:** In the hero stage, Tux overlaps the end of `"Wafi Annafis"`, feels slightly small, and can spin `90°–180°` (turning his back toward the visitor) after clicks, drags, or physics collisions. Visitors should see a larger, front-facing Tux resting cleanly beside the single-line `"Wafi Annafis"` headline while still being able to drag and throw him playfully.
2. **Case study back-navigation redirect loop:** Navigating from `/` to `/projects/[slug]` via a project card and then clicking **Back to work** (or any header link back to `/`) immediately replays the dark overlay and redirects back to `/projects/[slug]`. Next.js 16 (`cacheComponents: true`) preserves `/` inside React `<Activity mode="hidden">` instead of unmounting it, so stale `transitionState` in `ProjectGrid` re-triggers `CaseStudyOverlay` as soon as `/` becomes visible again.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Scale Tux noticeably larger (`TARGET_MODEL_SIZE` up from `2.2` to `~2.95`) with matching collider proportions.
- Keep `"Wafi Annafis"` on a single line scaled slightly down (`clamp(2.5rem, 7.2vw, 6.25rem)`) and shift Tux's resting `X` offset (`REST_OFFSET_FALLBACK_X` / `getRestingHomeX`) further right so Tux rests cleanly beside the name on initial load without overlapping it.
- Guarantee Tux never turns his back on the visitor (`yaw` bounded around `+Z` front, returning smoothly to front-facing after clicks/throws).
- Eliminate the `/projects/[slug]` -> `/` redirect loop cleanly while keeping Next.js `cacheComponents: true` and the `CaseStudyOverlay` transition intact.

### Non-Goals
- Redesigning the rest of the hero card, the case-study MDX layout, or replacing Rapier physics / `CaseStudyOverlay`.
- Disabling `cacheComponents: true` in `next.config.ts`.

### Anti-Goals
- **Never** accumulate unbounded `yaw` on pointer clicks/drags or let Rapier torque spin Tux past `±50°` around `Y`.
- **Never** rely solely on `window.pageshow` to clear React state across Next.js App Router `<Activity>` client navigations.

---

## 3. Constraints

- **Stack:** Next.js `16.5.1` (`cacheComponents: true`), React `19.3.1`, `@react-three/fiber`, `@react-three/rapier`, `gsap`.
- **Existing tests:** Must keep `tests/hero-cursor.test.mjs`, `tests/project-grid.test.mjs`, and `tests/webgl-isolation.test.mjs` passing (including no `EffectComposer`, no `transmission`, deferred Rapier mount, and `usePathname`/modified-click safety in `ProjectGrid`).

---

## 4. Approaches Considered

### Part 1 — Hero Tux Size, Placement & Front-Facing Guard
- **Approach A — Bounded yaw spring + playful hop (Selected):** Keep live Rapier drag-and-throw physics across the hero, scale `TARGET_MODEL_SIZE` + `CapsuleCollider` proportionally, scale the single-line headline down slightly and push resting `X` right, clamp `yaw` in both `throwStateRef` and the Rapier `RigidBody` orientation (with soft return-to-front spring), and replace `+90°` click rotation with a vertical hop + subtle tilt. Preserves tactile physics while guaranteeing Tux stays front-facing.
- **Approach B — Strict Y-rotation lock (Rejected):** Lock Rapier rotation axes completely and tilt only visually. Removes spin/tumble responsiveness during throws and wall bounces.

### Part 2 — `/projects/[slug]` Navigation Redirect Loop
- **Approach A — Clear `transitionState` on navigation & `<Activity>` hide (Selected):** Reset `transitionState` when `handleCovered` invokes `router.push`, and add `useLayoutEffect` cleanup in `ProjectGrid`, `CaseStudyOverlay`, and `HeaderNav` per Next.js 16 `<Activity>` guidance (`preserving-ui-state.md`). Preserves scroll/state caching and the dark-curtain transition.
- **Approach B — Disable `cacheComponents` or drop `CaseStudyOverlay` (Rejected):** Unnecessarily removes Next.js 16 route caching or the Lusion-style case-study curtain.

---

## 5. Decided Behavior & Builder Scope

- **[HeroFrame.tsx](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/src/components/dom/HeroFrame.tsx):** Keep `"Wafi Annafis"` on one line (`sm:whitespace-nowrap`, `max-w-none`) at a slightly smaller responsive scale (`clamp(2.5rem, 7.2vw, 6.25rem)`) so the right side of the hero stage remains open for Tux.
- **[HeroPhysics.tsx](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/src/components/canvas/HeroPhysics.tsx):**
  - Increase `TARGET_MODEL_SIZE` to `~2.95` and scale `CapsuleCollider` (`args` proportional to the new size) and `StaticPlaceholderSculpture` accordingly.
  - Update `REST_OFFSET_FALLBACK_X` and `getRestingHomeX(viewportWidth)` so Tux starts and rests cleanly to the right of `"Wafi Annafis"` on desktop (and safely clear of the text on narrow viewports).
  - Clamp `throwStateRef.current.yaw` (within `~±0.55` rad) and decay `yaw`/`pitch` smoothly back to `0` when not dragging; change click (`wasClick`) from `state.yaw += Math.PI * 0.5` to a playful hop/tilt impulse; and clamp/correct the Rapier `RigidBody` yaw in `useFrame` so Tux never turns his back (`|yaw| <= ~0.78` rad).
- **[ProjectGrid.tsx](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/src/components/dom/ProjectGrid.tsx), [CaseStudyOverlay.tsx](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/src/components/dom/CaseStudyOverlay.tsx), [HeaderNav.tsx](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/src/components/dom/HeaderNav.tsx):**
  - Clear `transitionState` inside `handleCovered` before `router.push`, and add `useLayoutEffect` cleanup on unmount/hide (`setTransitionState(null)`, curtain reset to `yPercent: 100`, drawer `setOpen(false)`).
- **Left to the builder:** Exact numeric tuning of `TARGET_MODEL_SIZE`, `getRestingHomeX`, collider radius/half-height, and yaw damping constants verified visually/via build & tests, plus adding regression test coverage in `tests/`.
