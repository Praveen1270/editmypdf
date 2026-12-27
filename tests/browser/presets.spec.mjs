import { test, expect } from "@playwright/test";
import { PDFDocument, PDFName, PDFString, PDFArray, decodePDFRawStream } from "pdf-lib";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import { readFile } from "node:fs/promises";
import { pages } from "./fixtures.mjs";

const pdfFile = (name, buffer) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(buffer) });

async function download(page, name = /^download pdf$/i) {
  const button = page.getByRole("button", { name });
  await expect(button).toBeVisible({ timeout: 45000 });
  const [result] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return readFile(await result.path());
}

function contentOperators(page) {
  const contents = page.node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray() : [contents];
  return streams.map(ref => Buffer.from(decodePDFRawStream(page.doc.context.lookup(ref)).decode()).toString("latin1")).join("\n");
}

test("Merge & Compress card keeps PDFs added one at a time in order", async ({ page }) => {
  await page.goto("/");
  await page.locator('article a[href="/workflows?preset=merge-compress"]').first().click();
  const picker = page.locator('input[type=file]').first();
  const run = page.getByRole("button", { name: /^run merge & compress workflow$/i });
  await picker.setInputFiles(pdfFile("first.pdf", await pages([311, 411])));
  await expect(page.getByText("first.pdf", { exact: true }).first()).toBeVisible();
  await expect(run).toBeDisabled();
  await picker.setInputFiles(pdfFile("second.pdf", await pages([511])));
  await expect(run).toBeEnabled();
  await run.click();
  const doc = await PDFDocument.load(await download(page));
  expect(doc.getPages().map(p => p.getWidth())).toEqual([311, 411, 511]);
});

for (const preset of ["merge-compress", "compress-protect", "rotate-numbers", "flatten-sanitize"]) {
  test(`workflow output: ${preset}`, async ({ page }) => {
    await page.goto("/workflows?preset=" + preset);
    const source = await PDFDocument.load(await pages([311, 411]));
    const field = source.getForm().createTextField("fixture");
    field.setText("Alice");
    field.addToPage(source.getPage(0), { x: 30, y: 300, width: 120, height: 20 });
    source.setAuthor("Test Author");
    source.context.lookup(source.context.trailerInfo.Info).set(PDFName.of("Reviewer"), PDFString.of("Test Reviewer"));
    const xmp = source.context.stream("PRIVATE-XMP-PACKET", { Type: "Metadata", Subtype: "XML" });
    source.catalog.set(PDFName.of("Metadata"), source.context.register(xmp));
    const input = [pdfFile("fixture.pdf", await source.save())];
    if (preset === "merge-compress") input.push(pdfFile("second.pdf", await pages([511])));
    await page.locator('input[type=file]').first().setInputFiles(input);
    if (preset === "compress-protect") await page.locator('input[type=password]').fill(" pass phrase ");
    await page.getByRole("button", { name: /^run .* workflow$/i }).click();
    let bytes = await download(page);
    if (preset === "compress-protect") {
      await expect(PDFDocument.load(bytes)).rejects.toThrow();
      await expect(decryptPDF(bytes, "pass phrase")).rejects.toThrow();
      bytes = Buffer.from(await decryptPDF(bytes, " pass phrase "));
    }
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(doc.getPages().map(p => p.getWidth())).toEqual(preset === "merge-compress" ? [311, 411, 511] : [311, 411]);
    if (preset === "rotate-numbers") {
      for (const [i, p] of doc.getPages().entries()) {
        expect(p.getRotation().angle).toBe(90);
        expect(contentOperators(p).toLowerCase()).toContain(Buffer.from(`Page ${i + 1} of 2`).toString("hex"));
      }
    }
    if (preset === "flatten-sanitize") {
      expect(doc.getForm().getFields()).toHaveLength(0);
      expect(doc.getAuthor() || "").toBe("");
      expect(doc.catalog.has(PDFName.of("Metadata"))).toBe(false);
      expect(doc.context.lookup(doc.context.trailerInfo.Info)?.has(PDFName.of("Reviewer")) ?? false).toBe(false);
      expect(bytes.includes(Buffer.from("PRIVATE-XMP-PACKET"))).toBe(false);
      expect(contentOperators(doc.getPage(0))).toContain(" Do");
    }
  });
}

test("horizontal flip exports a horizontal mirror transform", async ({ page }) => {
  await page.goto("/flip-pdf");
  await page.locator('input[type=file]').setInputFiles(pdfFile("source.pdf", await pages([320])));
  await page.getByRole("button", { name: "Flip PDF Pages" }).click();
  const doc = await PDFDocument.load(await download(page));
  expect(contentOperators(doc.getPage(0))).toContain("-1 0 0 1 320 0 cm");
});

async function stripes(page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 32, 16);
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, 16, 16);
    return canvas.toDataURL().split(",")[1];
  });
  return { name: "ink.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

test("thumbmark export keeps dark strokes and makes the paper transparent", async ({ page }) => {
  await page.goto("/thumbmark-generator");
  await page.locator('input[type=file]').setInputFiles(await stripes(page));
  const png = await download(page, /download transparent png/i);
  const pixels = await page.evaluate(async data => {
    const img = new Image();
    img.src = "data:image/png;base64," + data;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return [img.width, img.height, ctx.getImageData(4, 4, 1, 1).data[3], ctx.getImageData(20, 4, 1, 1).data[3]];
  }, png.toString("base64"));
  expect(pixels).toEqual([32, 16, 255, 0]);
});

test("scan exports selected photos with camera disabled", async ({ page }) => {
  await page.goto("/scan-to-pdf");
  await page.locator('input[type=file]').setInputFiles(await stripes(page));
  await page.getByRole("combobox", { name: "Page size" }).selectOption("fit");
  await page.getByRole("combobox", { name: "Scan filter" }).selectOption("bw");
  const doc = await PDFDocument.load(await download(page, /export pdf/i));
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).getSize()).toEqual({ width: 32, height: 16 });
  expect(doc.getPage(0).node.Resources().lookup(PDFName.of("XObject")).keys().length).toBe(1);
});

test("invoice opens at the top, previews edits and only saves on download", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await page.getByRole("button", { name: "Business", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.locator('article a[href="/gst-invoice"]').click();
  await expect(page.getByRole("heading", { level: 1, name: "GST Invoice Generator" })).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  for (const [field, value] of [
    ["Business name", "Fixture Seller"], ["Buyer name", "Fixture Buyer"], ["Invoice number", "INV-TEST-401"],
    ["State code (e.g. 27)", "27"], ["State code", "27"], ["Description", "Fixture Pencils"],
    ["Qty", "2"], ["Rate", "100"], ["GST%", "18"],
  ]) await page.getByPlaceholder(field, { exact: true }).fill(value);
  await page.getByRole("button", { name: "Preview invoice" }).click();
  const preview = page.getByRole("region", { name: "Invoice preview" });
  await expect(preview.locator("canvas")).toBeInViewport();
  await expect.poll(() => preview.locator("canvas").evaluate(canvas => {
    const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels.some((value, i) => i % 4 === 0 && value < 180 && pixels[i + 3] === 255);
  })).toBe(true);
  await expect(preview).toContainText("236.00");
  await expect(page.getByRole("heading", { name: "Saved Invoices (0)" })).toBeVisible();
  await page.getByPlaceholder("Rate", { exact: true }).fill("150");
  await expect(preview).toHaveCount(0);
  await page.getByRole("button", { name: "Preview invoice" }).click();
  await expect(preview).toContainText("354.00");
  await page.getByPlaceholder("Rate", { exact: true }).fill("100");
  const doc = await PDFDocument.load(await download(page, /generate & download invoice/i));
  await expect(preview.locator("canvas")).toBeVisible();
  const text = doc.getPages().map(p => {
    const hex = Array.from(contentOperators(p).matchAll(/<([a-f0-9]+)>\s*Tj/gi), match => Buffer.from(match[1], "hex").toString("latin1"));
    return hex.join(" ");
  }).join(" ").replace(/\s+/g, " ");
  for (const expected of ["Fixture Seller", "Fixture Buyer", "INV-TEST-401", "Fixture Pencils", "236.00"]) expect(text).toContain(expected);
  await expect(page.getByRole("heading", { name: "Saved Invoices (1)" })).toBeVisible();
});

test("manual audio transcript exports selectable PDF text offline", async ({ page }) => {
  await page.goto("/audio-to-pdf");
  await page.getByPlaceholder(/enter or refine transcript/i).fill("Transcript fixture 987");
  await page.getByRole("button", { name: "Export Transcript as PDF" }).click();
  const doc = await PDFDocument.load(await download(page));
  expect(contentOperators(doc.getPage(0)).toLowerCase()).toContain(Buffer.from("Transcript fixture 987").toString("hex"));
});

test("local whiteboard exports the drawn stroke to PNG", async ({ page }) => {
  await page.goto("/whiteboard");
  const canvas = page.locator("canvas").first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 4, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, y, { steps: 12 });
  await page.mouse.up();
  const png = await download(page, /export png/i);
  const ink = await page.evaluate(async data => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const surface = document.createElement("canvas");
    surface.width = image.width;
    surface.height = image.height;
    const ctx = surface.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const strip = ctx.getImageData(395, 240, 10, 20).data;
    return { width: image.width, height: image.height, dark: strip.some((value, index) => index % 4 === 0 && value < 100) };
  }, png.toString("base64"));
  expect(ink).toEqual({ width: 800, height: 500, dark: true });
});
