import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { pages } from "./fixtures.mjs";

test("ZIP keeps two same-name PDFs independently recoverable", async ({ page }) => {
  await page.goto("/pdf-to-zip");
  const files = await Promise.all([340, 470].map(async width => ({
    name: "notes.pdf", mimeType: "application/pdf", buffer: await pages([width])
  })));
  await page.locator('input[type=file]').setInputFiles(files);
  await page.getByRole("button", { name: /Create ZIP Archive/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Download ZIP$/i }).click();
  const zip = await JSZip.loadAsync(await readFile(await (await pending).path()));
  expect(Object.keys(zip.files).sort()).toEqual(["notes-2.pdf", "notes.pdf"]);
  for (const [i, name] of ["notes.pdf", "notes-2.pdf"].entries()) {
    expect(Buffer.from(await zip.file(name).async("uint8array"))).toEqual(files[i].buffer);
  }
});

test("recognize photographed notes and export a reviewed text PDF", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/handwriting-to-pdf");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 900; c.height = 260;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "black"; ctx.font = "60px Arial"; ctx.fillText("HELLO WORLD", 40, 140);
    return c.toDataURL().split(",")[1];
  });
  await page.locator('input[type=file]').setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  const text = page.locator("textarea");
  await expect(text).toHaveValue(/HELLO WORLD/i, { timeout: 130000 });
  await page.getByRole("button", { name: "Export Typed Text PDF" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Download PDF$/i }).click();
  const pdf = await PDFDocument.load(await readFile(await (await pending).path()));
  expect(pdf.getPageCount()).toBe(1);
});
