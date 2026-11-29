import { PDFDocument, degrees } from "pdf-lib";
import "regenerator-runtime/runtime.js";
import fontkit from "@pdf-lib/fontkit";
import { encryptPDF } from "@pdfsmaller/pdf-encrypt";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

// Distinct page widths are durable identity markers for output-order assertions.
export async function pages(widths) {
  const doc = await PDFDocument.create();
  widths.forEach((width, i) => {
    doc.addPage([width, 540]).drawText(`Fixture page ${i + 1}, width ${width}`, { x: 24, y: 500 });
  });
  return Buffer.from(await doc.save());
}

export async function writeFixtures(directory) {
  await mkdir(directory, { recursive: true });
  const single = await pages([320]);
  const sample = await pages([320, 400, 480]);
  const form = await PDFDocument.load(single);
  form.getForm().createTextField("Customer").addToPage(form.getPage(0), { x: 20, y: 400, width: 220, height: 32 });
  const multilingual = await PDFDocument.create();
  multilingual.registerFontkit(fontkit);
  const devanagari = await multilingual.embedFont(await readFile("public/fonts/edit-pdf/NotoSansDevanagari-Regular.ttf"));
  multilingual.addPage().drawText("नमस्ते भारत", { font: devanagari, x: 24, y: 700 });
  const table = await PDFDocument.create();
  const sheet = table.addPage();
  sheet.setRotation(degrees(90));
  sheet.drawText("Item               Price", { x: 30, y: 650 });
  sheet.drawText("Pencil             10", { x: 30, y: 620 });
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==", "base64");
  sheet.drawImage(await table.embedPng(pixel), { x: 20, y: 400, width: 60, height: 60 });
  const scanned = await PDFDocument.create();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const dataUrl = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 680;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "black";
      ctx.font = "48px Arial";
      ctx.fillText("Synthetic scan 2718", 28, 120);
      return canvas.toDataURL("image/png");
    });
    scanned.addPage([680, 240]).drawImage(await scanned.embedPng(dataUrl), { x: 0, y: 0 });
  } finally {
    await browser.close();
  }
  const files = {
    "single.pdf": single,
    "multi.pdf": sample,
    "scanned.pdf": await scanned.save(),
    "large-500-pages.pdf": await pages(Array.from({ length: 500 }, (_, i) => 320 + i)),
    "form.pdf": await form.save(),
    "indic-embedded.pdf": await multilingual.save(),
    "table-image-rotated.pdf": await table.save(),
    "encrypted.pdf": await encryptPDF(sample, "fixture-password", { algorithm: "AES-256" }),
    "truncated.pdf": sample.subarray(0, 34),
    "wrong-extension.txt": sample,
    "wrong-signature.pdf": Buffer.from("This is plain text."),
  };
  await Promise.all(Object.entries(files).map(([name, bytes]) => writeFile(resolve(directory, name), bytes)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await writeFixtures(process.argv[2] || ".audit/fixtures");
}
