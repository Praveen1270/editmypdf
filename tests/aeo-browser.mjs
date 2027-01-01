import { chromium } from "playwright";
import { statSync } from "node:fs";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

import next from 'next';
import {createServer} from 'node:http';
const app = process.env.BASE_URL ? null : next({dev:process.env.NODE_ENV !== "production",hostname:'127.0.0.1',port:3421});
await app?.prepare();
const server = app && createServer(app.getRequestHandler()).listen(3421,'127.0.0.1');
const browser = await chromium.launch();
try {
  const origin = process.env.BASE_URL || "http://127.0.0.1:3421";
  if (process.env.CHECK_METADATA) {
    process.env.METADATA_TEST_ORIGIN = origin;
    await import("./verify-metadata.mjs");
  }
  const request = async path => {
    const response = await fetch(origin + path, {redirect:"manual"});
    assert.equal(response.status,200,path);
    return response.text();
  };
  const guide = "/ilovepdf-alternatives";
  const html = await request(guide);
  assert.ok(html.includes('rel="canonical" href="https://editmypdf.co.in/ilovepdf-alternatives"'));
  assert.ok((await request("/sitemap.xml")).includes(guide));
  assert.ok((await request(guide+".md")).includes("PDF24"));
  assert.ok((await request("/faq")).includes('id="free-limits"'));
  const head = await fetch(origin + guide + ".md", {method:"HEAD"});
  const date = (await request(guide+".md")).match(/Last updated: (\d{4}-\d\d-\d\d)/)?.[1];
  assert.equal(head.headers.get("last-modified"),new Date(date).toUTCString());
  const mobile = await browser.newPage({viewport:{width:375,height:812},serviceWorkers:"block"});
  await mobile.route("**/*", route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  await mobile.goto(origin + guide);
  assert.equal(await mobile.locator("article tbody tr").count(),6);
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await mobile.goto(origin+"/pricing");
  await mobile.locator("#free-limits button[aria-expanded=true]").waitFor();
  assert.match(await mobile.locator("#free-limits").innerText(),/150 MB combined/);
  await mobile.close();
  const pricing = await fetch(origin+"/pricing",{redirect:"manual"});
  assert.ok(pricing.headers.get("location")?.endsWith("/faq#free-limits"),pricing.headers.get("location"));
  for (const path of ["/edit-pdf","/compress-pdf","/merge-pdf"]) {
    const body = await request(path);
    assert.ok(body.includes('href="'+guide+'"'),path);
    assert.ok(body.includes('id="worked-example"'),path);
    for (const [,url] of body.matchAll(/href="(\/examples\/[a-z-]+\.pdf)"/g)) {
      const sample = await fetch(origin + url);
      assert.equal(sample.status,200);
      assert.match(sample.headers.get("content-type"),/application\/pdf/);
    }
  }
  console.log("Comparison canonical, sitemap, Markdown, FAQ redirect, tool links and examples passed");
  for (const sample of ["merge","sample-scan","sample-text"]) {
    const merge = sample === "merge";
    const page = await browser.newPage({serviceWorkers:"block"});
    const url = origin;
    await page.route("**/*", route => route.request().url().startsWith(url) ? route.continue() : route.abort());
    await page.goto(url + (merge ? "/merge-pdf" : "/compress-pdf"), {timeout:90000});
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(() => document.querySelector(".tool-workspace input[type=file]")?.isConnected);
    const files = (merge ? ["statement-january","statement-february"] : [sample]).map(n => "public/examples/"+n+".pdf");
    const posts = [];
    page.on("request", r => { if (r.postDataBuffer()) posts.push(r.url()) });
    await page.locator('.tool-workspace input[type=file]').first().setInputFiles(files);
    if (!merge) await page.getByRole("button",{name:"Target file size",exact:true}).click();
    if (merge) await page.getByText(/Files to combine/).waitFor({timeout:15000}).catch(async e=>{console.log((await page.locator(".tool-workspace").innerText()).slice(0,600));throw e});
    await page.getByRole("button",{name:merge ? /^Merge 2 PDFs/ : /^Compress PDF$/}).last().click();
    const button = page.getByRole("button",{name:"Download PDF", exact:true});
    await button.waitFor({timeout:120000});
    const [download] = await Promise.all([page.waitForEvent("download"),button.click()]);
    const path = await download.path();
    const size = statSync(path).size;
    console.log(sample,files.map(f=>statSync(f).size), size, posts);
    assert.deepEqual(posts, []);
    const bytes = await readFile(path);
    const pdf = await PDFDocument.load(bytes);
    if (merge) {
      const pdfjs = await import("pdfjs-dist");
      const doc = await pdfjs.getDocument({data:new Uint8Array(bytes),standardFontDataUrl:process.cwd()+"/node_modules/pdfjs-dist/standard_fonts/"}).promise;
      for (const [i,month] of ["January","February"].entries()) {
        const text = await (await doc.getPage(i+1)).getTextContent();
        assert.ok(text.items.some(item => item.str.includes(month)));
      }
    } else if (sample === "sample-text") {
      assert.ok((await page.locator(".tool-workspace").innerText()).includes("Still above 500 KB"));
    }
    assert.equal(pdf.getPageCount(),merge ? 2 : sample==="sample-text" ? 180 : 1);
    if (!merge) assert.equal(size <= 500 * 1024, sample==="sample-scan");
    await page.close();
  }
} catch(error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  server?.close();
  await app?.close();
  if (app) process.exit(process.exitCode || 0);
}
