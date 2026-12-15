import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("ProjectVideoCard uses lazy preload (none before load, metadata under reducedMotion) + IntersectionObserver and has no duplicate title inside media frame", () => {
  const card = fs.readFileSync(
    path.join(root, "src/components/dom/ProjectVideoCard.tsx"),
    "utf8"
  );
  assert.match(
    card,
    /preload=\{shouldLoad\s*&&\s*reducedMotion\s*\?\s*["']metadata["']\s*:\s*["']none["']\}/
  );
  assert.match(card, /IntersectionObserver/);
  assert.match(card, /fallbackVisual/);
  assert.match(card, /data-cursor=["']view["']/);
  assert.match(card, /terminal/);
  assert.match(card, /edge-ai/);
  assert.match(card, /architecture/);
  assert.match(card, /useScenePreferences|prefers-reduced-motion/);
  // Media frame should not render {project.title} inside the 16:10 visual container
  const mediaMatch = card.match(/aspect-\[16\/10\][\s\S]*?<\/div>\s*\n\s*<div/);
  if (mediaMatch) {
    assert.equal(
      /project\.title/.test(mediaMatch[0]),
      false,
      "title must not be duplicated inside card visual frame"
    );
  }
});

test("ProjectGrid and CaseStudyOverlay implement 2-col grid, GSAP curtain, and pathname/modified-click safety", () => {
  const grid = fs.readFileSync(
    path.join(root, "src/components/dom/ProjectGrid.tsx"),
    "utf8"
  );
  const overlay = fs.readFileSync(
    path.join(root, "src/components/dom/CaseStudyOverlay.tsx"),
    "utf8"
  );

  assert.match(grid, /CaseStudyOverlay/);
  assert.match(grid, /ProjectVideoCard/);
  assert.match(grid, /md:grid-cols-2/);
  assert.match(grid, /metaKey|ctrlKey/);
  assert.match(grid, /usePathname/);
  assert.match(overlay, /#0c0e14/);
  assert.match(overlay, /gsap/);
});

test("Project detail page renders video player, reelClips switcher, repo pill, HeaderNav clearance, and back link", () => {
  const page = fs.readFileSync(
    path.join(root, "src/app/projects/[slug]/page.tsx"),
    "utf8"
  );
  assert.match(page, /metadata\.video/);
  assert.match(page, /metadata\.repoUrl/);
  assert.match(page, /metadata\.reelClips/);
  assert.match(page, /preload=["']metadata["']/);
  assert.match(page, /← Back|Back to work/);
  assert.match(page, /HeaderNav|pt-24/);
});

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

  const gridLayoutEffect = grid.match(/useLayoutEffect\(\(\)\s*=>\s*\{[\s\S]*?\},\s*\[\]\);/);
  assert.ok(gridLayoutEffect, "ProjectGrid must define useLayoutEffect cleanup");
  assert.match(gridLayoutEffect[0], /return\s*\(\)\s*=>\s*\{[\s\S]*?setTransitionState\(null\)/);
  assert.match(grid, /if\s*\(navigatedRef\.current\)\s*return;\s*\n\s*navigatedRef\.current\s*=\s*true;/);

  const overlayLayoutEffect = overlay.match(/useLayoutEffect\(\(\)\s*=>\s*\{[\s\S]*?\},\s*\[\]\);/);
  assert.ok(overlayLayoutEffect, "CaseStudyOverlay must define useLayoutEffect cleanup");
  assert.match(overlayLayoutEffect[0], /gsap\.killTweensOf\(curtain\)/);
  assert.match(overlayLayoutEffect[0], /yPercent:\s*100/);

  const navLayoutEffect = nav.match(/useLayoutEffect\(\(\)\s*=>\s*\{[\s\S]*?\},\s*\[\]\);/);
  assert.ok(navLayoutEffect, "HeaderNav must define useLayoutEffect cleanup");
  assert.match(navLayoutEffect[0], /return\s*\(\)\s*=>\s*\{[\s\S]*?setOpen\(false\)/);
});
