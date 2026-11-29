import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";

await mkdir(".audit", { recursive: true });
const base = process.env.PDFKIT_TEST_URL || "http://127.0.0.1:3000";
const engines = [chromium, firefox, webkit].filter(engine => !process.env.PDFKIT_BROWSER || engine.name() === process.env.PDFKIT_BROWSER);
assert.ok(engines.length, "Unsupported browser");
for (const engine of engines) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
    page.setDefaultTimeout(30_000);
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await page.getByRole("button", {name:/Switch to .* theme/}).waitFor({ timeout:120_000 });
    assert.equal(await page.locator("h1").textContent(), "Every PDF tool you need. Completely free.");
    const timing = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      const paint = performance.getEntriesByName("first-contentful-paint")[0];
      return { ttfbMs: Math.round(navigation.responseStart), domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd), fcpMs: paint ? Math.round(paint.startTime) : null };
    });
    console.log(engine.name(), "local navigation", timing);
    const directory = page.locator("#tools");
    const total = await directory.locator("article").count();
    assert.ok(total > 70);
    for (const width of [320,375,390,430,768,1024,1440,1920]) {
      await page.setViewportSize({width, height:800});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "overflow at " + width);
      if (engine === chromium && [375,1440].includes(width)) await page.screenshot({ path: ".audit/editmypdf-home-" + width + ".png" });
    }
    await page.setViewportSize({width:375,height:800});
    await page.getByLabel("Filter tools").fill("qqqzz123");
    await page.getByText("No matching tools", {exact:true}).waitFor();
    await page.getByRole("button", {name:"Clear filters"}).click();
    assert.equal(await directory.locator("article").count(),total);
    await page.locator("#mobile-category").selectOption("security-privacy");
    assert.ok(await directory.locator("article").count() < total);
    await page.getByLabel("Filter tools").fill("password");
    assert.ok(await directory.locator("article").count() > 0);
    await page.getByLabel("Tool categories and workspace navigation").click();
    await page.getByRole("link", {name:"All tools", exact:true}).first().click();
    await page.waitForFunction(n => document.querySelectorAll("#tools article").length === n, total);
    const favorite = directory.locator("article button").first();
    const before = await favorite.getAttribute("aria-pressed");
    await favorite.click();
    assert.notEqual(await favorite.getAttribute("aria-pressed"),before);
    await page.getByRole("button",{name:"Search all tools"}).click();
    const modal = page.getByRole("dialog");
    await modal.getByRole("combobox").fill("merge");
    await page.keyboard.press("Escape");
    await modal.waitFor({state:"hidden"});
    await page.locator('input[type="file"]').first().setInputFiles({name:"invalid.pdf",mimeType:"application/pdf",buffer:Buffer.from("Not a PDF")});
    await page.getByRole("alert").filter({hasText:"no PDF header"}).waitFor();
    await page.keyboard.press("Control+k");
    await modal.getByRole("combobox").fill("merge pdfs");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/merge-pdf");
    console.log(engine.name() + ": heading, registry, eight widths, category, search, navigation, starring, modal focus, invalid file and route launch passed");
  } finally {
    await browser.close();
  }
}
