import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pages } from "./fixtures.mjs";

const upload = (name, buffer) => ({ name, buffer, mimeType: "application/pdf" });

async function downloadWidths(page) {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /^download pdf$/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  const pdf = await PDFDocument.load(await readFile(await download.path()));
  return pdf.getPages().map(p => p.getWidth());
}

test("split exports the selected pages in the requested range", async ({ page }) => {
  await page.goto("/split-pdf");
  await page.locator("input[type=file]").first().setInputFiles(upload("pages.pdf", await pages([320, 410, 440, 470])));
  await page.getByPlaceholder("1-3, 5").fill("2-3");
  await page.getByRole("button", { name: "Split PDF", exact: true }).click();
  expect(await downloadWidths(page)).toEqual([410, 440]);
});

test("protect and unlock enforce the supplied password on the exported PDF", async ({ page }) => {
  await page.goto("/protect-pdf");
  await page.locator("input[type=file]").first().setInputFiles(upload("source.pdf", await pages([395, 425])));
  await page.getByPlaceholder("Enter document password").fill("fixture-password");
  await page.getByPlaceholder("Repeat document password").fill("fixture-password");
  await page.getByRole("button", { name: "Encrypt & Protect PDF" }).click();
  const result = page.waitForEvent("download");
  await page.getByRole("button", { name: /^download pdf$/i }).click();
  const encrypted = await readFile(await (await result).path());
  await expect(PDFDocument.load(encrypted)).rejects.toThrow(/encrypt/i);
  await page.goto("/unlock-pdf");
  await page.locator("input[type=file]").first().setInputFiles(upload("protected.pdf", encrypted));
  const field = page.getByPlaceholder("Enter PDF password");
  await field.fill("fixture-password");
  await page.getByRole("button", { name: "Unlock & Decrypt" }).click();
  expect(await downloadWidths(page)).toEqual([395, 425]);
});

test("text export contains both original page markers", async ({ page }) => {
  await page.goto("/pdf-to-text");
  await page.locator("input[type=file]").first().setInputFiles(upload("source.pdf", await pages([325, 425])));
  const result = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export .txt", exact: true }).click();
  const downloaded = await result;
  expect(downloaded.suggestedFilename()).toMatch(/\.txt$/i);
  const text = await readFile(await downloaded.path(), "utf8");
  expect(text).toContain("Fixture page 1, width 325");
  expect(text).toContain("Fixture page 2, width 425");
});

test("merge rejects a wrong extension, retries and exports in order twice", async ({ page }) => {
  await page.goto("/merge-pdf");
  const input = page.locator('input[type=file]').first();
  await input.setInputFiles(upload("incorrect.txt", Buffer.from("plain text")));
  await expect(page.getByRole("alert").filter({ hasText: /PDF|format/i }).first()).toBeVisible();
  const a = upload("a.pdf", await pages([321, 322]));
  const b = upload("b.pdf", await pages([423]));
  for (const [files, expected] of [[[a, b], [321, 322, 423]], [[b, a], [423, 321, 322]]]) {
    await input.setInputFiles(files);
    await page.getByRole("button", { name: /^merge 2 pdfs$/i }).click();
    expect(await downloadWidths(page)).toEqual(expected);
    await page.getByRole("button", { name: /return to editing|start over|start again/i }).click();
  }
});

test.describe("touch workspace", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });
  test("reorders the original pages with a tap", async ({ page }) => {
    await page.goto("/organize-pdf");
    await page.locator('input[type=file]').first().setInputFiles(upload("source.pdf", await pages([340, 440])));
    await page.getByRole("button", { name: "Move page 1 later" }).tap();
    await page.getByRole("button", { name: /save organized pdf/i }).tap();
    expect(await downloadWidths(page)).toEqual([440, 340]);
  });
});

for (const path of ["/", "/merge-pdf", "/organize-pdf"]) {
  test(`viewport sweep for ${path}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const measurements = [];
    for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const measured = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      measurements.push({ width, ...measured });
      expect.soft(measured.content, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(measured.viewport + 1);
    }
    await testInfo.attach("widths", { body: JSON.stringify(measurements), contentType: "application/json" });
  });
}
