import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SITE_URL } from "../lib/site";
import sitemap from "./sitemap";

// The sitemap, canonicals and titles are kept by hand per page; this catches a page added without them.
// shortcut: maps folders straight to routes, so it breaks on route groups or dynamic segments; adjust when one is added.
test("every page is in the sitemap, has its own canonical, and leaves the title suffix to the layout", () => {
  const listed = sitemap().map((entry) => entry.url);
  const pages = readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((file) => /(^|\/)page\.tsx$/.test(file));
  assert.ok(pages.length >= 3);
  for (const file of pages) {
    const route = `/${file.replace(/\/?page\.tsx$/, "")}`;
    const source = readFileSync(`src/app/${file}`, "utf8");
    assert.ok(listed.includes(route === "/" ? SITE_URL : SITE_URL + route), `${route} is missing from sitemap.ts`);
    assert.ok(source.includes(`canonical: "${route}"`), `${route} has no canonical of its own`);
    assert.doesNotMatch(source, /title: "[^"]*\| Strategic Freight Group LLC"/, `${route} repeats the layout's title suffix`);
  }
});
