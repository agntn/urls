import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

const output = new URL("../.output/public/", import.meta.url);
const read = (file) => readFileSync(new URL(file, output), "utf8");
const site = "https://urls.agntn.dev";

test("the Markdown indexes and full text cover the same pages", () => {
  const index = read("llms.txt");
  const headings = new Set(read("llms-full.txt").match(/^# .+$/gmu));
  const sitemap = read("sitemap.md");
  const pages = globSync("raw/**/*.md", { cwd: output }).map((file) => file.replaceAll("\\", "/"));
  for (const page of ["raw/index.md", "raw/guide.md", "raw/providers.md"]) {
    assert.ok(pages.includes(page), `Missing ${page}`);
  }
  for (const page of pages) {
    const link = `](${site}/${page})`;
    assert.ok(index.includes(link), `Missing ${page} in llms.txt`);
    assert.ok(sitemap.includes(link), `Missing ${page} in sitemap.md`);
    const heading = read(page).match(/^# .+$/mu)?.[0];
    assert.ok(headings.has(heading), `Missing ${page} in llms-full.txt`);
  }
});

test("the explorer is a web page, not a Markdown download", () => {
  assert.ok(read("sitemap.xml").includes(`<loc>${site}/discover</loc>`));
  assert.ok(read("llms.txt").includes(`](${site}/discover)`));
  assert.ok(read("guide.html").includes(`href="${site}/guide.md"`));
  assert.ok(!read("discover.html").includes('type="text/markdown"'));
});

test("publishing docs doesn't opt the site into AI training", () => {
  assert.doesNotMatch(read("robots.txt"), /ai-train=yes/iu);
});
