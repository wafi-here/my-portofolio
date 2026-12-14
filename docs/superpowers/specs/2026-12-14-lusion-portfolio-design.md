# Lusion-Inspired Interactive 3D Portfolio Design

**Date:** 2026-12-14
**Size:** Project (full multi-act WebGL + Next.js App Router redesign & stabilization)
**Selected Approach:** Approach 1 — Fixed Scissor-Safe Multi-View R3F + Native Video & GSAP Transitions

---

## 1. Intent & Why

Visitors landing on Wafi Annafis’s portfolio should immediately understand **who Wafi is** (systems, Web3, full-stack, edge AI, and Linux infrastructure engineer at SMKN 1 Cimahi), inspect his **live GitHub repository history** and his **real creations** in `src/content/projects/`, and experience the **same tactile craft, kinetic energy, and visual awe** as `lusion.co` (`lusion.mp4`).

Today, the live prototype fails that bar due to blocking startup performance, WebGL viewport bleeding, and layout/content defects observed in `Screencast from 2026-12-14 11-21-10.mp4`:
1. **20+ second startup freeze ("Page Unresponsive"):** `Preloader.tsx` stalls at `00` while Rapier WASM (`HeroPhysics.tsx`), two separate `<Environment resolution={256}>` PMREM lightformer passes (`HeroPhysics.tsx` and `ScrollShowcase.tsx`), `transmission` FBO materials (`ScrollShowcase.tsx`), and `<EffectComposer>` (`SpatialTunnel.tsx`) initialize synchronously on the main thread.
2. **WebGL bleed across `<View>` boundaries:** `SpatialTunnel.tsx` renders `@react-three/postprocessing` (`<EffectComposer>` + `<Bloom>`), which writes full-screen passes directly to the shared `<Canvas>` in `SceneCanvas.tsx`, ignoring Drei `<View>` scissor rects and painting the dark wireframe tunnel over `ScrollShowcase` and other views.
3. **Alignment, duplication & unfinished stubs:** The sticky `h-16` header overlaps `ScrollShowcase`’s sticky `h-screen` top bar (`01 / 03`); the Case Studies cards repeat every title twice without visual media; `ScrollShowcase.tsx` links to nonexistent `/work/*` routes instead of `/projects/[slug]`; and four files in `src/components/dom/` (`HeroFrame.tsx`, `MagneticCursor.tsx`, `ProjectGrid.tsx`, `ScopeAccordion.tsx`) are 0-byte empty stubs.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Instant, non-blocking reveal:** Smooth `00 → 100` Lusion-style preloader that never freezes the browser tab, revealing the hero promptly even before heavier background physics settle.
- **Zero WebGL bleed & rock-solid alignment:** Every `<View>` stays strictly clipped to its DOM container across desktop and mobile viewports, with no sticky-header overlap.
- **Full 6-Act Lusion Experience Flow:**
  1. Preloader + Hero 3D Crosses with fluid cursor ripple distortion
  2. "Who I Am" editorial statement + Kinetic 3D Blue Ribbon & Iridescent Accent + `PLAY REEL` interactive showcase modal
  3. 2-Column Featured Work grid featuring real MP4 screencasts (`public/*.mp4`) + full-screen case-study transition to `/projects/[slug]`
  4. Live GitHub contribution activity, pinned repositories, and hairline Technical Scope accordion
  5. Isolated Dark-to-Vibrant 3D Tunnel → Shatter Reveal finale ("Let's work together!") + floating tech/creative badges
  6. Clean studio footer + "Keep Scrolling / Next Page" continuous exploration bar
- **Real engineering credibility:** Preserve and elevate `getGitHubPortfolioData()` (`src/lib/github.ts`), `GitHubHeatmap`, and the MDX case studies in `src/content/projects/`.

### Non-Goals
- Rebuilding `lusion.co` as a static Astro site or copying Lusion’s proprietary brand copy, GLTF astronaut assets, or client projects.
- Rendering all 8 project MP4s simultaneously inside a single WebGL `VideoTexture` world (Approach 2).
- Adding a CMS or backend database; project content stays local in `src/content/projects/*.mdx` and media stays in `public/`.

### Anti-Goals
- **Never** mount `@react-three/postprocessing` (`<EffectComposer>`) inside a Drei `<View>` sharing `<Canvas>` with other `<View>`s.
- **Never** autoplay all 8 MP4s (especially 11MB `hypertrack-pro.mp4` and 14MB `riyadhul-mubarokah.mp4`) eagerly on initial page load.
- **Never** block initial page paint on remote font downloads or synchronous WASM/PMREM shader compilation.
- **Never** duplicate project titles inside both an opaque placeholder box and the caption below it.

---

## 3. Constraints

- **Framework & Toolchain:** Next.js `16.5.1` (Turbopack) with `cacheComponents: true` and `partialPrefetching: true` (`next.config.ts`), React `19.3.1`, TypeScript `5`, Tailwind CSS v4 (`@tailwindcss/turbopack`), shadcn/ui (`@base-ui/react`), MDX (`@next/mdx`). Follow `node_modules/next/dist/docs/` conventions for Next 16 caching/async params.
- **3D & Motion Stack:** `three` (`0.187.0`), `@react-three/fiber` (`9.8.2`), `@react-three/drei` (`10.7.9`), `@react-three/rapier` (`2.2.0`), `gsap` (`3.15.1`), `lenis` (`1.3.30`), `motion` (`15.0.2`).
- **Offline / Sandbox Font Resilience:** `Project Status.md` showed `next/font/google` failing when offline; keep fallback font metrics clean or local font support (`lusion.co` is reference only—do not redistribute proprietary Lusion fonts unless licensed; use Space Grotesk / JetBrains Mono or safe local/fallback sans & mono).
- **Accessibility & Reduced Motion:** Respect `prefers-reduced-motion: reduce` (already wired in `SceneCanvas.tsx`, `SmoothScroll.tsx`, and `Preloader.tsx`), preserve keyboard navigation and semantic landmarks, and provide clean fallbacks when WebGL is unavailable.
- **Media Assets in `public/`:**
  - `digital-inheritance.mp4` (321 KB)
  - `fdi-call.mp4` (364 KB)
  - `fdi-call-telegram-bot.mp4` (2.0 MB)
  - `hypertrack-pro.mp4` (11 MB)
  - `riyadhul-mubarokah.mp4` (14 MB)
  - `sirius-emplye-tracker.mp4` (894 KB)
  - `web-database-auth.mp4` (2.6 MB)
  - `zenith-productivity-helper.mp4` (686 KB)

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Fixed Scissor-Safe Multi-View R3F + Native Video & GSAP Transitions** | Keep `SceneCanvas.tsx`'s single `<Canvas>` + `<View.Port />`. Remove `<EffectComposer>`, duplicate `<Environment>`, and `transmission` FBO passes; defer Rapier init; add a scissor-safe GLSL hero fluid distortion, kinetic 3D ribbon, `PLAY REEL` modal, viewport-lazy `<video>` cards + GSAP/View-Transition case study expand, and isolated multi-stage tunnel finale. | Preserves Next.js App Router/RSC/MDX cleanly, guarantees layout alignment because DOM owns geometry, and streams 11–14MB MP4s safely without GPU texture pressure. Card hover FX use DOM/cursor + subtle shader/SVG overlays rather than per-pixel WebGL `VideoTexture` warping. | **Selected** — best balance of Lusion craft, stability, and maintainability on the existing stack. |
| **2. Unified Single-Scene WebGL World** | Replace `<View>` portals with one continuous R3F camera/scene behind the DOM driving Hero → Ribbon → 8 `THREE.VideoTexture` planes → Tunnel → Shatter on scroll. | Closest pixel-level GLSL distortion on video planes and single-pass bloom, but fragile DOM-to-WebGL bounding-box sync across resizes/mobile and heavy VRAM load for 8 video textures. | Rejected — excessive fragility and GPU cost. |
| **3. Lightweight No-WASM Hybrid** | Drop `@react-three/rapier` completely for deterministic `useFrame` math and handle all transitions/cards in pure DOM + CSS/GSAP. | Fastest possible startup and zero WASM overhead, but loses real rigid-body cross collisions in the hero. | Rejected — user wants true Lusion-grade interactive 3D hero physics. |

---

## 5. Architecture & Detailed Design (Decided Behavior)

### 5.1 Root Rendering, Performance & WebGL Isolation (`SceneCanvas.tsx`, `Preloader.tsx`, `SmoothScroll.tsx`)
- **Preloader (`src/components/dom/Preloader.tsx`):**
  - Renders the dark `#0c0e14` full-screen reveal with Wafi's header/tags, center progress bar morphing into a clean geometric mark (`W` / block emblem), and bottom-left giant tabular counter (`00 → 100`).
  - Must **never** block on synchronous WASM or multi-pass shader compilation: run on a deterministic timeline capped with a short readiness check (`document.fonts.ready` / canvas mount) so it completes smoothly in ~1.0–1.4s and slides up (`yPercent: -100`, `expo.inOut`).
- **Single Shared `<Canvas>` (`src/components/canvas/SceneCanvas.tsx`):**
  - Keep one fixed `<Canvas>` with `<View.Port />` and `dpr={[1, 2]}` (capped cleanly for thermal/FPS stability).
  - **Eliminate global `<EffectComposer>` and `transmission`:** Remove `<EffectComposer>` and `<Bloom>` from all `<View>` scenes so no full-screen postprocessing pass overwrites neighboring views. Use emissive/additive halo meshes, custom GLSL Fresnel/glow shaders, and studio specular lighting instead.
  - **Shared / Lightweight Lighting:** Replace multiple heavy `<Environment resolution={256}>` PMREM renders with a single lightweight procedural environment or shared studio `Lightformer` setup (low resolution `64` or matcap/physical lighting) so initial frame compilation does not hang Chrome.
- **Custom Magnetic Cursor (`src/components/dom/MagneticCursor.tsx`):**
  - Implement the Lusion-style adaptive cursor on pointer-fine (`hover: hover`) devices: subtle dot by default, expanding into a crisp circular badge (`+`, `×`, `PLAY`, `VIEW`, `DRAG`) when hovering interactive targets (Hero 3D viewport, `PLAY REEL`, Project Cards, Modal close, `LET'S TALK`).

### 5.2 Act 1 — Header & Hero Stage (`HeroFrame.tsx`, `HeroPhysics.tsx`)
- **Minimal Top Bar:** Fixed/sticky translucent bar (`Wafi Annafis` wordmark left; pill controls right: subtle interaction status pill, `LET'S TALK •` scrolling to `#contact` in Act 5, and `MENU ••` drawer/overlay with smooth links to `#work`, `#capabilities`, `#activity`, and `#contact`). Ensure hero & sticky sections account for header height (`pt-20` / `min-h-[calc(100svh-4rem)]`) so nothing clips underneath.
  - **Call made (minor):** Navigation links point to `/#work` and `/projects/[slug]` rather than creating a separate `/projects` archive route (`src/app/projects/page.tsx`), avoiding duplication with the Featured Work grid on `/`.
- **Hero Frame (`HeroFrame.tsx`):**
  - Light studio `#e4eaf3` canvas framing a crisp `#f4f7fb` rounded viewport with `+` corner crosshairs and bottom `SCROLL TO EXPLORE` bar.
  - Headline introducing Wafi clearly above/around the viewport: e.g. *"Systems, Web3 & Full-Stack Engineer building durable software"* with concise identity subline (`Wafi Annafis · SMKN 1 Cimahi`) and CTAs (`Selected work`, `Contact`).
- **Interactive 3D Crosses + Fluid Cursor Ripple (`HeroPhysics.tsx`):**
  - Keep the glossy cobalt (`#1a2ffb`), ceramic (`#f4f7fb`), obsidian (`#10131a`), and steel 3D cross bodies with pointer repulsion + click-to-scatter impulse, deferred cleanly (mounted inside `Suspense` after first paint / non-blocking physics step) so Rapier WASM never stalls the preloader.
  - Layer a **lightweight GLSL cursor ripple / iridescent displacement plane** (or shader post-layer confined strictly inside the hero `<View>` camera frustum) so moving the pointer across the hero viewport produces Lusion’s signature liquid distortion feel.

### 5.3 Act 2 — "Who I Am" Editorial Band, Kinetic Blue Ribbon & `PLAY REEL`
*(Replaces the broken, redundant 3-act `ScrollShowcase.tsx`)*
- **Editorial Introduction & Kinetic Ribbon:**
  - Giant expressive display heading (*"Engineering Built to Outlast Trends"*) paired with an animated sweeping 3D cobalt spline ribbon + subtle iridescent glass accent inside a dedicated scissor-safe `<View>`, plus a `"• OUR APPROACH"` pill action scrolling smoothly to `#capabilities` (`ScopeAccordion`).
- **Full-Bleed `PLAY REEL` Band & Interactive Reel Modal:**
  - Wide dark rounded showcase band displaying `PLAY ▶ REEL` over a muted preview loop (cycling highlights from `public/*.mp4`), using the magnetic `+` cursor on hover.
  - Clicking `PLAY REEL` opens a full-screen Lusion-style **Interactive Showcase Player**:
    - Displays a tiled/curated selector of the 8 screencasts in `public/` with active video playback, `PLAY / PAUSE`, scrub bar, `MUTE / UNMUTE`, project title & stack, direct `"Open Case Study →"` link, and the circular `×` magnetic cursor to close.

### 5.4 Act 3 — Featured Work (10-Project 2-Column Visual Grid) & Smooth Case-Study Transition (`ProjectGrid.tsx`, `/projects/[slug]`)
- **2-Column Project Grid (`ProjectGrid.tsx`) — 10 MDX Case Studies:**
  - Renders clean, Lusion-style rounded `16:10` visual cards—**no duplicate text boxes inside the media frame**.
  - **New MDX Case Studies Added (`src/content/projects/`):**
    - `web-database-auth.mdx` (*"Evaluasi Siswa — Academic Analytics & Auth System"*, PHP/MySQL/Auth/Chart analytics, repo `https://github.com/wafi-here/web-database-auth`) → `/web-database-auth.mp4`
    - `zenith-productivity-helper.mdx` (*"Zenith — Peak Productivity & Life Demand Planner"*, focus mode, Rule of 3, time-blocking & quick notes, repo `https://github.com/wafi-here/productivity-helper-app`) → `/zenith-productivity-helper.mp4`
  - **Existing MDX Media Mapping:**
    - `zero-knowledge-inheritance-vault.mdx` → `/digital-inheritance.mp4`
    - `nusantara-pulse.mdx` → `/fdi-call.mp4` (with `/fdi-call-telegram-bot.mp4` also accessible in its case study & `PLAY REEL`)
    - `hypertrack-pro.mdx` → `/hypertrack-pro.mp4`
    - `riyadhul-mubarokah-portal.mdx` → `/riyadhul-mubarokah.mp4`
    - `sirius-task-tracker.mdx` → `/sirius-emplye-tracker.mp4`
  - **Non-video MDX Case Studies (Fallback Visual Cards):**
    - `linux-server-utilities.mdx`, `offline-edge-ai-screening.mdx`, and `portfolio-architecture.mdx` render bespoke interactive/animated terminal or architecture schematic cards matching the dark `#0c0e14` / `#1a2ffb` studio look so every card feels intentional.
  - **MDX Frontmatter Extension (`src/lib/mdx.ts`):** Extend `ProjectMeta` with optional `video?: string` and `reelClips?: string[]` fields so both `ProjectGrid` and `PLAY REEL` read directly from MDX metadata.
  - **Video Performance Rule:** All card `<video>` tags use `preload="none"` or `preload="metadata"`, `muted`, `playsInline`, `loop`, and play **only when intersected into the viewport or hovered** (via `IntersectionObserver`), preventing 11MB + 14MB concurrent downloads on initial load.
  - **Hover & Metadata:** On hover, media subtly scales (`1.03`) with a crisp sheen/magnetic `VIEW` cursor; below each frame sits uppercase monospace stack tags + `→ Project Title` slide-in arrow + concise 1–2 line summary.
- **Smooth Case-Study Transition & `/projects/[slug]` Redesign:**
  - Clicking a card triggers a smooth full-screen/shared-element transition (GSAP overlay / Next.js View Transition) into a Lusion-style split/editorial Case Study page (`src/app/projects/[slug]/page.tsx`): `← BACK` pill, project title & summary, `STACK / SERVICES` & `LINKS` (GitHub repo), hero MP4 video player (or architecture header), and the rich MDX article below.

### 5.5 Act 4 — Live GitHub History & Technical Scope (`ScopeAccordion.tsx`, `GitHubHeatmap`)
- **Explicit Section Placement (Light Studio Surface):** Act 4 sits on the light `#e4eaf3` / `#f4f7fb` surface *before* the dark `SpatialTunnel` finale. `ScopeAccordion.tsx` moves out of `SpatialTunnel.tsx` into Act 4 (`#capabilities`) right alongside the GitHub section (`#activity`), matching the approved storyboard.
- **GitHub Contribution Activity & Pinned Repos:**
  - Keep `getGitHubPortfolioData()` (`src/lib/github.ts`) and `GitHubHeatmap` (`src/components/github-calendar.tsx`), styled cleanly in `#f4f7fb` rounded containers matching the studio grid.
  - For repos where `repo.description` is `null` (as seen in the screencast), display a clean fallback label (e.g., `"Open-source repository on GitHub"`) or language/topic tag instead of `"No description provided."`
- **Technical Scope (`ScopeAccordion.tsx`):**
  - Clean hairline accordion on the light studio surface (implementing the currently empty `ScopeAccordion.tsx`, styled with `#0e1015` text and `border-border` hairlines) covering Full-Stack & Distributed Systems, Smart Contracts & Web3, Desktop/Mobile/Edge AI, and Linux Networking & Infrastructure, using smooth height animation and rotating `+` → `×` cobalt indicator.

### 5.6 Act 5 — Isolated 3D Tunnel → Vibrant Corridor → Shatter Finale (`SpatialTunnel.tsx`, `#contact`)
- Refactor `SpatialTunnel.tsx` from a generic `children` wrapper into the dedicated **Act 5 Finale (`#contact`)**, replacing the standalone light `#contact` section at the bottom of `src/app/page.tsx`. Implement a **multi-stage, scissor-isolated 3D sequence**:
  - **Stage A (Entry):** Headline *"Where Systems Engineering Meets Immersive Craft"* zooming into a dark cosmic `#0c0e14` depth space.
  - **Stage B (Wireframe Tunnel):** Camera glides along the `CatmullRomCurve3` spline through dark-to-cobalt glowing instanced frames (using emissive/additive glow shaders—no `<EffectComposer>`).
  - **Stage C (Vibrant Corridor → Shatter Reveal):** Tunnel geometry shifts into Lusion-inspired bright cobalt/white swirling rings, then parts/shatters into floating geometric shards to reveal **"Let's work together!"** surrounded by orbiting interactive tech/domain badges (`ZK`, `RUST`, `BASE L2`, `LINUX`, `EDGE AI`, `NEXT.JS`) and direct contact actions (`wafiannafis767@gmail.com`, `GitHub @wafi-here`).

### 5.7 Act 6 — Footer & Next-Page Exploration Bar
- Clean light `#e4eaf3` footer housing Wafi's background & contact details moved from the old `#contact` band (`Cimahi, West Java, Indonesia`, `SMKN 1 Cimahi — Sistem Informasi Jaringan dan Aplikasi, 2025 to Present`, `wafiannafis767@gmail.com`, `GitHub (@wafi-here)`).
- Bottom dark Lusion-style bar (`KEEP SCROLLING TO EXPLORE` / `FEATURED WORK` / `BACK TO TOP` or featured case study shortcut) with animated progress line.
  - **Call made (minor):** The bottom exploration bar links to `/#work` or cycles into the top featured case study (`/projects/zero-knowledge-inheritance-vault`) rather than a standalone `/projects` archive page.

---

## 6. What's Left to the Builder

- Exact GLSL shader math for the hero fluid cursor ripple, kinetic ribbon material, and tunnel emissive/halo glow (within the strict no-`<EffectComposer>` rule).
- Exact GSAP `ScrollTrigger` start/end offsets, scrub damping values, and motion curves across breakpoints.
- Optional generation of lightweight poster thumbnails (`.jpg`/`.webp`) or compressed preview clips for `hypertrack-pro.mp4` (11MB) and `riyadhul-mubarokah.mp4` (14MB) if needed during performance tuning, while preserving full quality in the Reel/case-study player.
- Extracting shared `Crosshair` / pill button primitives cleanly and removing/replacing the obsolete `ScrollShowcase.tsx` (and broken `/work/*` references).
- Ensuring `.superpowers/` is added to `.gitignore` and cleaning up any unused boilerplate.
