import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { generatePageMetadata, generateToolMetadataById } from "../lib/seo.ts";
import { SITE_CONFIG } from "../lib/site-config.ts";
import { getGuide, guideEntries } from "../lib/guides.ts";
import { metadata as verification } from "../app/tool-test/page.tsx";

// Run against a local Next server. Parsing the HTTP response also checks what crawlers see.
const origin = process.env.METADATA_TEST_ORIGIN || "http://localhost:3000";
const routes = readdirSync("app", { recursive: true })
  .filter((file) => path.basename(file) === "page.tsx")
  .map((file) => "/" + path.dirname(file).split(path.sep).filter((part) => part !== ".").join("/"))
  .flatMap(route => route === "/guides/[lang]/[[...slug]]" ? guideEntries().map(g => g.path) : [route])
  .sort();
const privateRoutes = new Set(["/recent", "/starred", "/offline", "/tool-test"]);
const titles = new Set();
const descriptions = new Set();
const images = new Set();
const lengths = [];

function verifyCopy(route, title, description) {
  assert.ok(title && title.length <= 60 && !/(?:\.\.\.|…)$/.test(title), route + " title");
  assert.ok(description.length >= 70 && description.length <= 160, route + " description");
  assert.ok(!titles.has(title) && !descriptions.has(description), route + " duplicate copy");
  titles.add(title);
  descriptions.add(description);
  lengths.push({ route, title: title.length, description: description.length });
}

assert.throws(() => generateToolMetadataById("missing-record"), (error) => error.digest?.includes("404"));
const article = generatePageMetadata({
  canonical: "/sample/?sort=name#details",
  title: "Guide to processing PDF documents locally in your browser",
  description: SITE_CONFIG.description,
  type: "article",
  publishedTime: "2026-01-01",
  modifiedTime: "2026-01-02",
  image: { url: "/logo.png", width: 512, height: 512, alt: "Sample cover" },
});
assert.equal(article.title.absolute, "Guide to processing PDF documents locally in your browser");
assert.equal(article.alternates.canonical, SITE_CONFIG.url + "/sample");
assert.equal(article.openGraph.type, "article");
assert.equal(article.openGraph.publishedTime, "2026-01-01");
assert.equal(article.openGraph.modifiedTime, "2026-01-02");
assert.equal(article.openGraph.images[0].url, SITE_CONFIG.url + "/logo.png");

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const route of routes) {
    const response = await fetch(new URL(route, origin), { redirect: "manual" });
    if (route === "/tool-test" && response.status === 404) {
      verifyCopy(route, verification.title.absolute, verification.description);
      assert.equal(verification.alternates.canonical, SITE_CONFIG.url + route);
      assert.deepEqual(verification.robots, { index: false, follow: true });
      continue;
    }
    assert.equal(response.status, 200, route);
    const head = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const meta = (name) => doc.head.querySelector('meta[name="' + name + '"], meta[property="' + name + '"]')?.content;
      return {
        title: doc.title,
        description: meta("description"),
        canonicals: Array.from(doc.head.querySelectorAll('link[rel="canonical"]'), (link) => link.getAttribute("href")),
        ogTitle: meta("og:title"), ogDescription: meta("og:description"), url: meta("og:url"),
        site: meta("og:site_name"), type: meta("og:type"), image: meta("og:image"),
        width: meta("og:image:width"), height: meta("og:image:height"), alt: meta("og:image:alt"),
        card: meta("twitter:card"), robots: meta("robots"),
        viewport: meta("viewport"), viewports: doc.head.querySelectorAll('meta[name="viewport"]').length, lang: doc.documentElement.lang,
      };
    }, await response.text());
    verifyCopy(route, head.title, head.description);
    assert.equal(head.canonicals.length, 1, route);
    assert.equal(new URL(head.canonicals[0]).href, new URL(route, SITE_CONFIG.url).href, route);
    assert.equal(head.url, head.canonicals[0], route);
    assert.equal(head.ogTitle, head.title, route);
    assert.equal(head.ogDescription, head.description, route);
    assert.equal(head.site, SITE_CONFIG.name, route);
    assert.equal(head.type, getGuide(route)?.isArticle ? "article" : "website", route);
    assert.equal(head.card, "summary_large_image", route);
    assert.ok(head.alt && Number(head.width) > 0 && Number(head.height) > 0, route);
    assert.equal(new URL(head.image).protocol, "https:", route);
    images.add(head.image);
    const directives = head.robots?.split(/,\s*/) ?? [];
    assert.equal(directives.includes("noindex"), privateRoutes.has(route), route);
    if (privateRoutes.has(route)) assert.ok(directives.includes("follow"), route);
    assert.equal(head.viewports, 1, route);
    assert.equal(head.viewport, "width=device-width, initial-scale=1", route);
    assert.equal(head.lang, "en", route);
  }
  for (const image of images) {
    const url = new URL(image);
    const target = url.origin === SITE_CONFIG.url ? new URL(url.pathname, origin) : url;
    assert.equal((await fetch(target, { method: "HEAD" })).status, 200, image);
  }
  console.table(lengths);
  console.log("Verified metadata for " + routes.length + " page routes.");
} finally {
  await browser.close();
}
