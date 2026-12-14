# Lusion-Inspired Interactive 3D Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Wafi Annafis's Next.js 16 portfolio into a non-blocking, bleed-free, 6-act Lusion-inspired 3D interactive experience showcasing all 10 MDX case studies, 8 MP4 screencasts in `public/`, and live GitHub activity.

**Architecture:** Preserve the single persistent root `<Canvas>` + Drei `<View.Port />` pattern in `src/components/canvas/SceneCanvas.tsx`, eliminating `<EffectComposer>` and heavy multi-pass `Environment`/`transmission` shaders so every 3D section stays strictly clipped to its DOM bounds and compiles without freezing the main thread. Pair deferred/lightweight R3F scenes (Hero Physics + GLSL fluid ripple, Kinetic 3D Ribbon, multi-stage Tunnel-to-Shatter Finale) with viewport-lazy native `<video>` cards, a `PLAY REEL` showcase modal, a magnetic cursor, and GSAP/Next View Transition case-study navigation.

**Tech Stack:** Next.js 16.5.1 (Turbopack, `cacheComponents`, `partialPrefetching`), React 19.3.1, TypeScript 5, Tailwind CSS v4, Three.js 0.187, React Three Fiber 9.8, Drei 10.7, Rapier 2.2, GSAP 3.15, Lenis 1.3, Motion 15, `@next/mdx`, Node 22 built-in test runner (`node --test`).

**Spec:** [2026-12-14-lusion-portfolio-design.md](file:///home/wafiannafis/my_Project/wafi-porto/my-portfolio/docs/superpowers/specs/2026-12-14-lusion-portfolio-design.md)

## Global Constraints

- Next.js `16.5.1` App Router with `cacheComponents: true` and `partialPrefetching: true` (`next.config.ts`); follow `node_modules/next/dist/docs/` conventions for async route `params` and Suspense boundaries.
- Never mount `@react-three/postprocessing` (`<EffectComposer>`) or `transmission` FBO materials inside a Drei `<View>` sharing `<Canvas>` with other `<View>`s.
- Never block initial paint on Rapier WASM initialization, multi-pass PMREM `<Environment resolution={256}>` rendering, or remote font downloads.
- Never autoplay all 8 MP4 screencasts eagerly on initial load (`hypertrack-pro.mp4` is 11 MB and `riyadhul-mubarokah.mp4` is 14 MB); card `<video>` elements must use `preload="none"` and play only when visible or hovered.
- Never duplicate a project title inside both an opaque card visual box and the caption below it.
- Preserve `getGitHubPortfolioData()` (`src/lib/github.ts`), `GitHubHeatmap`, and `prefers-reduced-motion: reduce` / WebGL-unsupported fallbacks across all interactive scenes.
- No standalone `/projects` archive page (`src/app/projects/page.tsx`); navigation points to `/#work` and `/projects/[slug]`.

## Review Focus

- **Startup freeze / Rapier WASM stall:** `Preloader.tsx` must finish `00 → 100` and slide up in ~1.1s even if Rapier WASM or WebGL shader compilation is slow or WebGL is disabled.
- **Sticky header & viewport clipping:** Fixed/sticky top bar (`h-16`) must never overlap hero crosshairs, `ScrollTrigger` sections, or `/projects/[slug]` headers across `375px` mobile and `1440px` desktop.
- **Large MP4 network/memory spike:** Scrolling rapidly past 10 cards must pause off-screen `<video>` elements via `IntersectionObserver` and avoid downloading 11–14 MB MP4s until visible/hovered or opened in `PLAY REEL`.
- **Null GitHub repo descriptions & missing MDX video:** Repos with `description === null` must show `"Open-source repository on GitHub"`, and non-video MDX projects (`linux-server-utilities`, `offline-edge-ai-screening`, `portfolio-architecture`) must render bespoke visual schematic/terminal cards rather than empty boxes or broken `<video>` elements.
- **Keyboard & touch accessibility:** `MagneticCursor` must stay hidden on touch (`pointer: coarse`) and reduced-motion devices; `MENU` drawer and `ReelModal` must close on `Escape` and restore scroll/focus cleanly.

---

### Task 1: MDX Media Schema, 2 New Case Studies & Repo Hygiene

**Files:**
- Modify: `.gitignore`
- Modify: `src/lib/mdx.ts`
- Modify: `src/content/projects/zero-knowledge-inheritance-vault.mdx`
- Modify: `src/content/projects/nusantara-pulse.mdx`
- Modify: `src/content/projects/hypertrack-pro.mdx`
- Modify: `src/content/projects/riyadhul-mubarokah-portal.mdx`
- Modify: `src/content/projects/sirius-task-tracker.mdx`
- Modify: `src/content/projects/linux-server-utilities.mdx`
- Modify: `src/content/projects/offline-edge-ai-screening.mdx`
- Modify: `src/content/projects/portfolio-architecture.mdx`
- Create: `src/content/projects/web-database-auth.mdx`
- Create: `src/content/projects/zenith-productivity-helper.mdx`
- Create: `tests/projects-mdx.test.mjs`

**Interfaces:**
- Produces in `src/lib/mdx.ts`:
  ```ts
  export type FallbackVisualKind = "terminal" | "edge-ai" | "architecture";
  export interface ProjectMeta {
    slug: string;
    title: string;
    summary: string;
    date: string;
    stack: string[];
    repoUrl?: string;
    video?: string;
    reelClips?: string[];
    category?: string;
    fallbackVisual?: FallbackVisualKind;
  }
  export function getProjectSlugs(): string[];
  export async function getAllProjects(): Promise<ProjectMeta[]>;
  ```

- [ ] **Step 1: Add `.superpowers/` to `.gitignore`**

Append `.superpowers/` to `.gitignore` so local visual-companion brainstorm state is never committed.

- [ ] **Step 2: Write the failing MDX metadata & media integrity test**

Create `tests/projects-mdx.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const projectsDir = path.join(root, "src/content/projects");
const publicDir = path.join(root, "public");

function parseMetadataFields(source) {
  const videoMatch = source.match(/video:\s*"([^"]+)"/);
  const fallbackMatch = source.match(/fallbackVisual:\s*"([^"]+)"/);
  const clipsMatch = source.match(/reelClips:\s*\[([^\]]*)\]/s);
  const reelClips = clipsMatch
    ? [...clipsMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1])
    : [];
  return {
    video: videoMatch?.[1] ?? "",
    fallbackVisual: fallbackMatch?.[1] ?? "",
    reelClips,
  };
}

test("all 10 MDX case studies exist and reference valid media or fallbackVisual", () => {
  const files = fs.readdirSync(projectsDir).filter((f) => f.endsWith(".mdx")).sort();
  assert.equal(files.length, 10);
  assert.ok(files.includes("web-database-auth.mdx"));
  assert.ok(files.includes("zenith-productivity-helper.mdx"));

  for (const file of files) {
    const src = fs.readFileSync(path.join(projectsDir, file), "utf8");
    const { video, fallbackVisual, reelClips } = parseMetadataFields(src);
    if (video) {
      assert.ok(video.startsWith("/"), `${file} video must start with /`);
      assert.ok(fs.existsSync(path.join(publicDir, video.slice(1))), `missing ${video}`);
    } else {
      assert.ok(
        ["terminal", "edge-ai", "architecture"].includes(fallbackVisual),
        `${file} without video must declare fallbackVisual`
      );
    }
    for (const clip of reelClips) {
      assert.ok(fs.existsSync(path.join(publicDir, clip.slice(1))), `missing clip ${clip}`);
    }
  }
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test tests/projects-mdx.test.mjs`
Expected: FAIL (`8 !== 10`, missing `web-database-auth.mdx` and `zenith-productivity-helper.mdx`).

- [ ] **Step 4: Update `src/lib/mdx.ts`, wire media fields into existing 8 `.mdx` files, and create the 2 new `.mdx` case studies**

- Update `ProjectMeta` in `src/lib/mdx.ts` with `video`, `reelClips`, `category`, and `fallbackVisual`.
- Add `video` / `reelClips` / `category` to the 5 video-backed MDX files:
  - `zero-knowledge-inheritance-vault.mdx`: `video: "/digital-inheritance.mp4"`
  - `nusantara-pulse.mdx`: `video: "/fdi-call.mp4"`, `reelClips: ["/fdi-call.mp4", "/fdi-call-telegram-bot.mp4"]`
  - `hypertrack-pro.mdx`: `video: "/hypertrack-pro.mp4"`
  - `riyadhul-mubarokah-portal.mdx`: `video: "/riyadhul-mubarokah.mp4"`
  - `sirius-task-tracker.mdx`: `video: "/sirius-emplye-tracker.mp4"`
- Add `fallbackVisual` to the 3 non-video MDX files:
  - `linux-server-utilities.mdx`: `fallbackVisual: "terminal"`
  - `offline-edge-ai-screening.mdx`: `fallbackVisual: "edge-ai"`
  - `portfolio-architecture.mdx`: `fallbackVisual: "architecture"`
- Create `src/content/projects/web-database-auth.mdx`:
  - `title`: `"Evaluasi Siswa — Academic Analytics & Auth System"`
  - `summary`: `"PHP & MySQL academic analytics dashboard featuring encrypted HTTP-only cookie authentication, Mean vs. Median outlier detection, AI-assisted JSON import, and configurable graduation criteria."`
  - `date`: `"2026-09-10"`, `stack`: `["PHP", "MySQL", "JavaScript", "Chart.js", "HTTP-Only Auth", "JSON Import"]`
  - `repoUrl`: `"https://github.com/wafi-here/web-database-auth"`, `video`: `"/web-database-auth.mp4"`
  - Write concise architecture & features MDX body covering login/register flow, `nilai_siswa` CRUD, Mean/Median outlier engine, and graduation threshold settings.
- Create `src/content/projects/zenith-productivity-helper.mdx`:
  - `title`: `"Zenith — Peak Productivity & Life Demand Planner"`
  - `summary`: `"Personal execution workspace organizing Creative, Experiential, and Attitudinal life demands with Rule-of-3 prioritization, time-blocking, Focus Mode, BrainDump, and weekly reviews."`
  - `date`: `"2026-11-02"`, `stack`: `["TypeScript", "React", "Tailwind CSS", "Local Storage", "Focus Timer"]`
  - `repoUrl`: `"https://github.com/wafi-here/productivity-helper-app"`, `video`: `"/zenith-productivity-helper.mp4"`
  - Write concise architecture & features MDX body covering Life Demand quadrants, Rule of 3, Focus Mode, BrainDump, and History/Weekly Review.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/projects-mdx.test.mjs && npx tsc --noEmit`
Expected: PASS and 0 TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add .gitignore src/lib/mdx.ts src/content/projects/*.mdx tests/projects-mdx.test.mjs
git commit -m "feat: add MDX media schema and two new project case studies"
```

---

### Task 2: Non-Blocking Preloader & Scissor-Safe Shared WebGL Canvas

**Files:**
- Modify: `src/components/canvas/SceneCanvas.tsx`
- Modify: `src/components/dom/Preloader.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Create: `tests/webgl-isolation.test.mjs`

**Interfaces:**
- Consumed from `src/components/canvas/SceneCanvas.tsx`:
  - `useScenePreferences(): { reducedMotion: boolean; webglSupported: boolean; ready: boolean }`
  - `SceneCanvas({ children, className }: SceneCanvasProps)`
  - `SceneView({ children, className, fallback, interactive }: SceneViewProps)`
  - `SharedStudioLights({ accentIntensity?: number })` — lightweight `<ambientLight>` + dual `<directionalLight>` rig replacing multi-pass `<Environment resolution={256}>` PMREM generation.

- [ ] **Step 1: Write failing WebGL isolation & preloader non-blocking contract test**

Create `tests/webgl-isolation.test.mjs` scoping Task 2 checks to `SceneCanvas.tsx` and `Preloader.tsx` (Task 6 expands the scan to all `src/components/canvas/` files after `ScrollShowcase.tsx` is removed and `SpatialTunnel.tsx` is refactored):

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/webgl-isolation.test.mjs`
Expected: FAIL (`Preloader.tsx` uses `useProgress`).

- [ ] **Step 3: Update `SceneCanvas.tsx`, `Preloader.tsx`, `layout.tsx`, and `globals.css`**

- In `SceneCanvas.tsx`:
  - Expose `ready: boolean` (flipped after first animation frame on mount) in `SceneContext` alongside `reducedMotion` and `webglSupported`.
  - Cap `<Canvas dpr={[1, 1.5]}>` for smooth 60fps across laptops while preserving crispness.
  - Export `SharedStudioLights({ accentIntensity = 0.85 }: { accentIntensity?: number })` providing key, cobalt rim, and cool fill lights without PMREM cube-map stalls.
- In `Preloader.tsx`:
  - Remove `useProgress()` completely so Rapier/shaders never freeze the counter at `00`.
  - Run a crisp 0.95s GSAP `00 → 100` count-up (`tabular-nums`), morph the center bar into a stylized geometric `"W"` mark at 100, and slide the `#0c0e14` overlay up (`yPercent: -100`, `expo.inOut`, `duration: 0.75`) before unmounting. Ensure `prefers-reduced-motion: reduce` skips immediately.
- In `layout.tsx` & `globals.css`:
  - Mount `<MagneticCursor />` (from Task 3—or import stub cleanly once Task 3 lands; keep `layout.tsx` minimal here and wire `MagneticCursor` in Task 3 so Task 2 builds green on its own).
  - Add smooth view-transition / custom cursor utility styles and `.lusion-pill` button tokens in `globals.css`, keeping offline-safe font stack (`Space_Grotesk` + `JetBrains_Mono` with system fallbacks).

- [ ] **Step 4: Run verification**

Run: `node --test tests/webgl-isolation.test.mjs && npx tsc --noEmit`
Expected: PASS and 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/canvas/SceneCanvas.tsx src/components/dom/Preloader.tsx src/app/globals.css tests/webgl-isolation.test.mjs
git commit -m "fix: make Preloader non-blocking and isolate shared SceneCanvas"
```

---

### Task 3: Magnetic Cursor, Header Navigation, Hero Frame & Fluid Hero Physics

**Files:**
- Create: `src/components/dom/HeaderNav.tsx`
- Modify: `src/components/dom/MagneticCursor.tsx`
- Modify: `src/components/dom/HeroFrame.tsx`
- Modify: `src/components/canvas/HeroPhysics.tsx`
- Modify: `src/app/layout.tsx`
- Create: `tests/hero-cursor.test.mjs`

**Interfaces:**
- Produces in `src/components/dom/MagneticCursor.tsx`:
  - `export function MagneticCursor(): React.JSX.Element | null` — reads `[data-cursor="play" | "view" | "drag" | "close" | "plus"]` and `[data-cursor-label]` on `pointer: fine` devices when `reducedMotion === false`.
- Produces in `src/components/dom/HeaderNav.tsx`:
  - `export function HeaderNav(): React.JSX.Element` — sticky `h-16` header (`Wafi Annafis`, `LET'S TALK •` -> `#contact`, `MENU ••` toggle opening accessible full-screen/drawer nav with Escape close and focus management; links strictly to `/#work`, `/#capabilities`, `/#activity`, `/#contact`).
- Produces in `src/components/dom/HeroFrame.tsx`:
  - `export function HeroFrame({ totalContributions }: { totalContributions: number }): React.JSX.Element` — Lusion-style rounded hero viewport (`+` crosshairs, giant headline, `HeroPhysics` canvas, `SCROLL TO EXPLORE` bar, `pt-4` spacing below `h-16` header).
- Produces in `src/components/canvas/HeroPhysics.tsx`:
  - `export function HeroPhysics({ className?: string }): React.JSX.Element`

- [ ] **Step 1: Write failing test for navigation targets, cursor accessibility, and deferred physics**

Create `tests/hero-cursor.test.mjs`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/hero-cursor.test.mjs`
Expected: FAIL (`HeaderNav.tsx` missing, `MagneticCursor.tsx` empty).

- [ ] **Step 3: Implement `MagneticCursor.tsx`, `HeaderNav.tsx`, `HeroFrame.tsx`, `HeroPhysics.tsx`, and mount `MagneticCursor` in `layout.tsx`**

- `MagneticCursor.tsx`:
  - Check `window.matchMedia("(pointer: fine)").matches` and `!(window.matchMedia("(prefers-reduced-motion: reduce)").matches)` before rendering.
  - Smooth GSAP `quickTo` tracking of cursor coordinates (`x`, `y`), morphing from a subtle 10px cobalt/ink dot into a 72px frosted/light circular badge displaying `+`, `×`, `PLAY`, `VIEW`, or `DRAG` when hovering elements carrying `data-cursor`.
- `HeaderNav.tsx`:
  - Sticky `h-16` backdrop header matching `#e4eaf3/85` with `Wafi Annafis` left, pill controls right: `LET'S TALK •` (`href="/#contact"`) and `MENU ••` button toggling an animated `#0c0e14` menu overlay (`Work` `/#work`, `Capabilities` `/#capabilities`, `Activity` `/#activity`, `Let's talk` `/#contact`) with `Escape` key handler + body scroll unlock on close.
- `HeroFrame.tsx`:
  - Account cleanly for `h-16` header (`min-h-[calc(100svh-4rem)]`).
  - Lusion-style centered/editorial display headline above/overlapping the `#f4f7fb` rounded viewport (`+` corner crosshairs, `data-cursor="drag"` on the interactive 3D area, bottom bar with role summary, live GitHub contribution count, `Selected work` / `Contact` pills, and `SCROLL TO EXPLORE`).
- `HeroPhysics.tsx`:
  - Use `SharedStudioLights` from `SceneCanvas.tsx` (removing `<Environment resolution={256}>`).
  - Gate `<Physics>` mounting behind a deferred `physicsReady` state (`requestAnimationFrame` + short idle tick after mount) while showing a lightweight static/slow-orbiting render of the 12 crosses immediately—eliminating the 20s startup freeze.
  - Add a subtle behind-cluster GLSL `ShaderMaterial` backdrop plane (`uPointer`, `uVelocity`, `uTime`) that creates Lusion's signature iridescent fluid cursor ripple strictly inside the hero `<View>`.
- Wire `<MagneticCursor />` into `src/app/layout.tsx`.

- [ ] **Step 4: Run verification**

Run: `node --test tests/hero-cursor.test.mjs && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dom/MagneticCursor.tsx src/components/dom/HeaderNav.tsx src/components/dom/HeroFrame.tsx src/components/canvas/HeroPhysics.tsx src/app/layout.tsx tests/hero-cursor.test.mjs
git commit -m "feat: implement MagneticCursor, HeaderNav, HeroFrame, and deferred fluid HeroPhysics"
```

---

### Task 4: Act 2 — Kinetic 3D Ribbon & Interactive `PLAY REEL` Player

**Files:**
- Delete: `src/components/canvas/ScrollShowcase.tsx`
- Create: `src/components/canvas/KineticRibbon.tsx`
- Create: `src/components/dom/PlayReelSection.tsx`
- Create: `src/components/dom/ReelModal.tsx`
- Create: `tests/reel-modal.test.mjs`

**Interfaces:**
- Consumes: `ProjectMeta` from `src/lib/mdx.ts`, `SceneView` / `SharedStudioLights` from `src/components/canvas/SceneCanvas.tsx`.
- Produces:
  - `KineticRibbon({ className?: string })` — scissor-safe 3D cobalt `TubeGeometry` spline ribbon + iridescent Fresnel accent synced to scroll.
  - `PlayReelSection({ projects }: { projects: ProjectMeta[] })` — editorial "Engineering Built to Outlast Trends" + kinetic ribbon band (`• OUR APPROACH` -> `#capabilities`) + full-bleed `PLAY ▶ REEL` preview trigger opening `ReelModal`.
  - `ReelModal({ open, onClose, items, initialIndex }: ReelModalProps)` — interactive showcase player cycling all 8 screencasts in `public/*.mp4` (including `fdi-call-telegram-bot.mp4`) with `PLAY/PAUSE`, `MUTE/UNMUTE`, scrub timeline, tile selector, `"Open Case Study →"` link to `/projects/[slug]`, and `Escape` / `×` magnetic cursor close.

- [ ] **Step 1: Write failing test for `ReelModal` item mapping and `ScrollShowcase` removal**

Create `tests/reel-modal.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("obsolete ScrollShowcase and /work links are removed", () => {
  assert.equal(
    fs.existsSync(path.join(root, "src/components/canvas/ScrollShowcase.tsx")),
    false,
    "ScrollShowcase.tsx should be deleted"
  );
});

test("ReelModal supports keyboard Escape, Play/Pause, Mute, Scrub, and Case Study navigation", () => {
  const modal = fs.readFileSync(path.join(root, "src/components/dom/ReelModal.tsx"), "utf8");
  assert.match(modal, /Escape/);
  assert.match(modal, /\/projects\//);
  assert.match(modal, /muted/);
  assert.match(modal, /currentTime/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/reel-modal.test.mjs`
Expected: FAIL (`ScrollShowcase.tsx` still exists, `ReelModal.tsx` missing).

- [ ] **Step 3: Delete `ScrollShowcase.tsx` and implement `KineticRibbon.tsx`, `PlayReelSection.tsx`, and `ReelModal.tsx`**

- Delete `src/components/canvas/ScrollShowcase.tsx`.
- Implement `KineticRibbon.tsx`:
  - Sweeping `CatmullRomCurve3` cobalt `TubeGeometry` (`#1a2ffb`) with subtle scroll-driven rotation/draw progress via GSAP `ScrollTrigger` + custom Fresnel iridescent glow material (no `<EffectComposer>` or `transmission`).
- Implement `PlayReelSection.tsx`:
  - Top half: Giant editorial heading *"Engineering Built to Outlast Trends"*, `KineticRibbon` `<SceneView>` behind/beside Wafi's concise bio (*"SMKN 1 Cimahi · Systems, Web3, Edge AI & Linux infrastructure"*), and `"• OUR APPROACH"` pill button scrolling smoothly to `#capabilities`.
  - Bottom half: Full-bleed dark rounded `PLAY ▶ REEL` trigger band (`data-cursor="play"`) with an ambient `<video preload="none">` highlight loop (activated only via `IntersectionObserver`, choosing a lightweight <1 MB clip such as `/digital-inheritance.mp4` or `/fdi-call.mp4` for the ambient background so initial load stays light).
- Implement `ReelModal.tsx`:
  - Derives the 8 playable reel entries from `projects` (`video` + `reelClips`, deduplicating by `src` while keeping both `/fdi-call.mp4` and `/fdi-call-telegram-bot.mp4` selectable with clear labels).
  - Full-screen `#0c0e14/95` modal (`role="dialog"`, `aria-modal="true"`): active `<video>` player with bottom scrub range input, `PLAY / PAUSE`, `MUTE / UNMUTE`, clickable 8-clip selector strip, `"Open Case Study →"` Next.js `<Link href={/projects/${item.slug}}>`, and close button (`data-cursor="close"`) + `Escape` listener.

- [ ] **Step 4: Run verification**

Run: `node --test tests/reel-modal.test.mjs && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git rm src/components/canvas/ScrollShowcase.tsx
git add src/components/canvas/KineticRibbon.tsx src/components/dom/PlayReelSection.tsx src/components/dom/ReelModal.tsx tests/reel-modal.test.mjs
git commit -m "feat: add KineticRibbon, PlayReelSection, and interactive ReelModal"
```

---

### Task 5: Act 3 — 10-Project Visual Grid, Lazy Video Cards & `/projects/[slug]` Redesign

**Files:**
- Create: `src/components/dom/ProjectVideoCard.tsx`
- Create: `src/components/dom/CaseStudyOverlay.tsx`
- Modify: `src/components/dom/ProjectGrid.tsx`
- Modify: `src/app/projects/[slug]/page.tsx`
- Create: `tests/project-grid.test.mjs`

**Interfaces:**
- Consumes: `ProjectMeta` from `src/lib/mdx.ts`.
- Produces:
  - `ProjectVideoCard({ project, index, onNavigate }: { project: ProjectMeta; index: number; onNavigate?: (project: ProjectMeta) => void })`
  - `ProjectGrid({ projects }: { projects: ProjectMeta[] })`

- [ ] **Step 1: Write failing test for lazy video loading, non-duplicate titles, and fallback cards**

Create `tests/project-grid.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("ProjectVideoCard uses preload=none + IntersectionObserver and has no duplicate title inside media frame", () => {
  const card = fs.readFileSync(path.join(root, "src/components/dom/ProjectVideoCard.tsx"), "utf8");
  assert.match(card, /preload=["']none["']/);
  assert.match(card, /IntersectionObserver/);
  assert.match(card, /fallbackVisual/);
  // Media frame should not render {project.title} inside the 16:10 visual container
  const mediaMatch = card.match(/aspect-\[16\/10\][\s\S]*?<\/div>\s*\n\s*<div/);
  if (mediaMatch) {
    assert.equal(/project\.title/.test(mediaMatch[0]), false, "title must not be duplicated inside card visual frame");
  }
});

test("Project detail page renders video player when metadata.video is present", () => {
  const page = fs.readFileSync(path.join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  assert.match(page, /metadata\.video/);
  assert.match(page, /← Back|Back to work/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/project-grid.test.mjs`
Expected: FAIL (`ProjectVideoCard.tsx` missing, `[slug]/page.tsx` doesn't render `metadata.video`).

- [ ] **Step 3: Implement `ProjectVideoCard.tsx`, `CaseStudyOverlay.tsx`, `ProjectGrid.tsx`, and update `src/app/projects/[slug]/page.tsx`**

- `ProjectVideoCard.tsx`:
  - Renders a clean `aspect-[16/10]` rounded `[14px]` dark `#0c0e14` visual frame (`data-cursor="view"`):
    - If `project.video` exists: `<video ref={videoRef} src={shouldLoad ? project.video : undefined} preload="none" muted loop playsInline />`, setting `shouldLoad = true` & calling `.play()` only when `IntersectionObserver` intersects or pointer hovers, and `.pause()` when off-screen! Overlay only a minimal index tag (`01`) + subtle cobalt status dot—no duplicate `project.title` inside the visual frame.
    - If no `project.video` (`terminal` / `edge-ai` / `architecture`): render a crisp visual schematic matching `project.fallbackVisual` (e.g., animated Linux terminal prompt lines for `terminal`, optical CameraX reticle grid for `edge-ai`, node-graph topology for `architecture`).
  - Below the frame: uppercase monospace stack tags (capped cleanly at 4 + `+N` badge), `→ {project.title}` slide-in hover headline, and 2-line summary.
- `CaseStudyOverlay.tsx` + `ProjectGrid.tsx`:
  - 2-column responsive grid (`grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2`) displaying all 10 MDX case studies.
  - `ProjectGrid.tsx` mounts `<CaseStudyOverlay />` directly; clicking a card triggers a smooth GSAP full-screen `#0c0e14` curtain transition before calling `router.push(/projects/${project.slug})` so navigating into case studies feels seamless like `lusion.mp4`.
- `src/app/projects/[slug]/page.tsx`:
  - Lusion-style editorial split header: `← Back` pill linking to `/#work`, title, summary, `STACK` badges, GitHub `Launch Repo` pill when `metadata.repoUrl` is set, full-width rounded MP4 `<video controls playsInline preload="metadata">` player when `metadata.video` exists (plus companion `metadata.reelClips` switcher if > 1 clip, e.g. `Nusantara Pulse` + Telegram Bot clip), and the styled MDX body below (`pt-24` so it clears the fixed/sticky `HeaderNav` cleanly).

- [ ] **Step 4: Run verification**

Run: `node --test tests/project-grid.test.mjs && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dom/ProjectVideoCard.tsx src/components/dom/CaseStudyOverlay.tsx src/components/dom/ProjectGrid.tsx src/app/projects/[slug]/page.tsx tests/project-grid.test.mjs
git commit -m "feat: add 10-project lazy-video ProjectGrid and Lusion case study page"
```

---

### Task 6: Act 4 (`ScopeAccordion` + GitHub Activity), Act 5 (Isolated Multi-Stage `SpatialTunnel` Finale) & Act 6 Footer

**Files:**
- Modify: `src/components/dom/ScopeAccordion.tsx`
- Modify: `src/components/canvas/SpatialTunnel.tsx`
- Modify: `src/app/page.tsx`
- Modify: `tests/webgl-isolation.test.mjs`

**Interfaces:**
- Consumes: `HeroFrame`, `PlayReelSection`, `ProjectGrid`, `ScopeAccordion`, `SpatialTunnel`, `GitHubHeatmap`, `getGitHubPortfolioData()`, `getAllProjects()`.
- Produces:
  - `ScopeAccordion({ items }: { items: ScopeItem[] })` — light-surface hairline accordion (`#capabilities`) with smooth expansion and rotating `+` → `×` cobalt indicator.
  - `SpatialTunnel()` — standalone Act 5 Finale (`#contact`) rendering the 3-stage scissor-isolated 3D sequence (Dark Entry → Emissive Wireframe Tunnel → Vibrant Cobalt/White Corridor Shatter into `"Let's work together!"` + orbiting domain badges + `wafiannafis767@gmail.com` & `GitHub @wafi-here`).

- [ ] **Step 1: Expand `tests/webgl-isolation.test.mjs` and add Act 4/5/6 verification assertions**

Update `tests/webgl-isolation.test.mjs` to assert:
- All files in `src/components/canvas/` have zero `<EffectComposer>`, zero `transmission`, zero `resolution={256}`.
- `src/app/page.tsx` renders `HeaderNav`, `HeroFrame`, `PlayReelSection`, `ProjectGrid`, `ScopeAccordion`, `GitHubHeatmap`, and `SpatialTunnel` in the 6-act order, handles `repo.description ?? "Open-source repository on GitHub"`, and has zero `"No description provided."` copy.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/webgl-isolation.test.mjs`
Expected: FAIL (`SpatialTunnel.tsx` still imports `EffectComposer`, `page.tsx` still uses `ScrollShowcase` & `"No description provided."`).

- [ ] **Step 3: Implement `ScopeAccordion.tsx`, refactor `SpatialTunnel.tsx`, and reassemble `src/app/page.tsx`**

- `ScopeAccordion.tsx`:
  - Clean light-surface hairline accordion (`border-border`) with accessible `<details>` / `<button aria-expanded>` toggle, smooth height/opacity transition, and rotating `+` indicator turning `#1a2ffb` on open.
- `SpatialTunnel.tsx`:
  - Remove `<EffectComposer>` and `<Bloom>` completely.
  - Keep the winding `CatmullRomCurve3` spline with `InstancedMesh` square frames and ambient spatial particles, adding:
    1. A second inner set of additive/emissive cobalt halo rings (`THREE.AdditiveBlending`, `depthWrite: false`) for real glowing depth without postprocessing.
    2. Scroll-driven 3-stage progression (`0 → 1` across `h-[280vh]`): Entry (*"Where Systems Engineering Meets Immersive Craft"*) → Wireframe/Cobalt Tunnel → Bright Vibrant Corridor & Shattering Shards revealing `"Let's work together!"` with floating domain badges (`ZK`, `RUST`, `BASE L2`, `LINUX`, `EDGE AI`, `NEXT.JS`) and direct Contact links (`#contact`, `wafiannafis767@gmail.com`, `https://github.com/wafi-here`).
- `src/app/page.tsx`:
  - Replace the inline `<header>` and `<ScrollShowcase />` with the clean 6-act layout:
    1. `<HeaderNav />` + `<HeroFrame totalContributions={totalContributions} />`
    2. `<PlayReelSection projects={projects} />`
    3. `#work`: `<ProjectGrid projects={projects} />`
    4. `#activity` & `#capabilities`: `<GitHubHeatmap />` + pinned/public repos (fallback `"Open-source repository on GitHub"`) + `<ScopeAccordion items={TECHNICAL_SCOPE} />` on the `#e4eaf3` / `#f4f7fb` surface
    5. `<SpatialTunnel />` (`#contact` finale)
    6. Act 6 Footer (`SMKN 1 Cimahi — Sistem Informasi Jaringan dan Aplikasi (2025 to Present)`, `Cimahi, West Java, Indonesia`, `wafiannafis767@gmail.com`, `GitHub`) + bottom dark exploration bar (`KEEP SCROLLING TO EXPLORE` / featured case study shortcut / `Back to top`).

- [ ] **Step 4: Run verification**

Run: `node --test tests/*.test.mjs && npx tsc --noEmit`
Expected: PASS across all test files and 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/dom/ScopeAccordion.tsx src/components/canvas/SpatialTunnel.tsx src/app/page.tsx tests/webgl-isolation.test.mjs
git commit -m "feat: complete 6-act Lusion layout, ScopeAccordion, and isolated Tunnel finale"
```

---

### Task 7: Full Production Build & Live Runtime Smoke Verification

**Files:**
- No code changes expected (fix inline if any lint, build, or runtime issue surfaces).

- [ ] **Step 1: Run all unit/contract tests, typecheck, lint, and production build**

Run:
```bash
node --test tests/*.test.mjs && npx tsc --noEmit && npm run lint && npm run build
```
Expected: All unit tests pass, 0 TS errors, 0 ESLint errors, `next build` succeeds cleanly including static generation for all 10 `/projects/[slug]` routes.

- [ ] **Step 2: Smoke-test the production server routes**

Start `npm run start` briefly in background, verify HTTP 200 on `/` and all 10 `/projects/<slug>` pages plus HTTP 200/206 on `/public` MP4 paths (e.g., `/digital-inheritance.mp4`, `/web-database-auth.mp4`, `/zenith-productivity-helper.mp4`), then stop the server cleanly.

- [ ] **Step 3: Visual & responsiveness check (optional headless browser or manual run)**

If Playwright/Chromium is available locally, capture desktop (`1440×900`) and mobile (`375×812`) screenshots across Hero, Play Reel, Featured Work, GitHub + Scope, Tunnel Finale, and a `/projects/[slug]` page to verify zero console errors, rapid preloader completion (< 2s), and zero WebGL bleed or header overlap.

- [ ] **Step 4: Final commit (if any polish fixes were needed)**

```bash
git status
```
Ensure working tree is clean and all verification passes after the final edit.
