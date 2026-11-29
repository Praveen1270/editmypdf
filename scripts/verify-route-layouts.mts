import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { PDF_TOOLS } from "../lib/tools-data";
import { SITE_CONFIG } from "../lib/site-config";

const paths = [...new Set(PDF_TOOLS.map(tool => tool.href.split("?")[0]))];
const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const base = process.env.PDFKIT_TEST_URL || "http://127.0.0.1:3191";
const browser = await chromium.launch();
const results = [];
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  await page.route(/^https?:\/\//, route => new URL(route.request().url()).origin === new URL(base).origin
    ? route.continue() : route.abort());
  let errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const path of paths) {
    errors = [];
    const response = await page.goto(new URL(path, base).href, { waitUntil: "load" });
    const headings = await page.locator("h1").allTextContents();
    const canonical = await page.locator('link[rel="canonical"]').first().getAttribute("href", { timeout: 15000 }).catch(() => null);
    const overflow = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 850 });
      const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (excess > 0) overflow.push({ width, excess });
    }
    results.push({ path, status: response?.status(), headings, canonical, overflow, errors: [...errors] });
  }
} finally {
  await browser.close();
}
await mkdir(".audit", { recursive: true });
await writeFile(".audit/route-layout-results.json", JSON.stringify(results, null, 2));
const failures = results.filter(result => result.status !== 200 || !result.headings.length ||
  result.canonical !== SITE_CONFIG.url + result.path || result.overflow.length || result.errors.length);
console.log(JSON.stringify({ paths: paths.length, widths, failures }, null, 2));
if (failures.length) process.exitCode = 1;
