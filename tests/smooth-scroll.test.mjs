import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("RootLayout does not lock html element to h-full which freezes Lenis ResizeObserver", () => {
  const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
  const htmlTag = layout.match(/<html[\s\S]*?>/)?.[0] ?? "";
  assert.equal(/\bh-full\b/.test(htmlTag), false, "<html> must not use h-full");
});

test("SmoothScroll observes document.body height changes to keep Lenis scroll limit synced", () => {
  const smoothScroll = fs.readFileSync(
    path.join(root, "src/components/dom/SmoothScroll.tsx"),
    "utf8"
  );
  assert.match(smoothScroll, /ResizeObserver/);
  assert.match(smoothScroll, /document\.body/);
  assert.match(smoothScroll, /lenis\.resize\(\)/);
  assert.match(smoothScroll, /autoRaf:\s*true/);
});
