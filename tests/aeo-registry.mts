import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GET as full } from "../app/llms-full.txt/route";
import { GET as index } from "../app/llms.txt/route";
import { listMarkdownRoutes, renderRoute } from "../lib/md/registry";
import { examples } from "../lib/pdf-examples";
import { assistantSource, recordLanding, trackExport } from "../lib/export-analytics";
import sitemapModule from "../app/sitemap";
const sitemap = typeof sitemapModule === "function" ? sitemapModule : (sitemapModule as {default: typeof sitemapModule}).default;

const routes = listMarkdownRoutes();
const content = await (await full()).text();
const directory = await (await index()).text();
const included = routes.filter(r => r.inLlmsFull);
assert.deepEqual([...content.matchAll(/<!-- source: (.*?) -->/g)].map(m=>m[1]).sort(),included.map(r=>r.url).sort());
assert.ok(content.includes("Total Documents: " + included.length));
for (const route of routes.filter(r=>!r.inLlmsFull)) assert.ok(directory.includes(route.mdUrl));
for (const sample of Object.values(examples)) {
  assert.ok(content.includes(sample.title));
  for (const [,name] of sample.files) assert.ok(existsSync("public/examples/"+name+".pdf"));
}
const comparison = "/ilovepdf-alternatives";
assert.ok(directory.includes(comparison+".md"));
assert.ok(sitemap().some(s=>s.url.endsWith(comparison) && s.lastModified));
assert.ok(renderRoute("/faq")?.markdown.includes("150 MB combined"));
assert.equal(assistantSource("?utm_source=openai",""),"ChatGPT");
assert.equal(assistantSource("","https://www.perplexity.ai/search/123"),"Perplexity");
assert.equal(assistantSource("","https://claude.ai.example.org/"),"Other");
assert.equal(assistantSource("?utm_source=private",""),"Unknown");
const events: unknown[] = [];
Object.assign(globalThis, {
  window: { va: (...args:unknown[]) => events.push(args) },
  document: { referrer: "https://claude.ai/chat/private" },
  location: { search: "?utm_source=openai&file=secret.pdf" },
});
trackExport("edit");
assert.equal(events.length,0);
recordLanding();
for (const tool of ["edit","compress","merge"] as const) trackExport(tool);
assert.deepEqual(events,["edit","compress","merge"].map(tool => [
  "event", { name:"PDF export", data:{ tool, source:"ChatGPT" }, options:undefined },
]));
console.log(included.length,"documents and",routes.length-included.length,"separate guides verified");
