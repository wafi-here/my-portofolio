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
