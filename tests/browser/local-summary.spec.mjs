import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

test("summarize a PDF locally and download selected source sentences", async ({ page }) => {
  const document = await PDFDocument.create();
  const sentences = [
    "The library opens on Monday.", "Library members can borrow four books.",
    "Every book is due in two weeks.", "The library stocks new books weekly.",
    "Summer reading events start in July.", "Members can renew books online."
  ];
  const source = document.addPage();
  sentences.forEach((s, i) => source.drawText(s, { x: 20, y: 700 - 25 * i, size: 12 }));
  const onlineRequests = [];
  page.on("request", req => {
    if (req.url().includes("generativelanguage.googleapis.com")) onlineRequests.push(req.url());
  });
  await page.goto("/ai-summarizer");
  await expect(page.getByRole("checkbox", { name: /Google Gemini/ })).not.toBeChecked();
  await page.locator('input[type="file"]').setInputFiles({
    name: "library.pdf", mimeType: "application/pdf", buffer: Buffer.from(await document.save())
  });
  await page.getByRole("button", { name: "Summarize", exact: true }).click();
  const output = page.getByLabel("PDF summary");
  await expect(output).toHaveValue(/library|books/i, { timeout: 45000 });
  const summary = await output.inputValue();
  const included = sentences.filter(sentence => summary.includes(sentence));
  expect(included).toHaveLength(4);
  expect(summary).toBe(included.join(" "));
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .txt" }).click();
  const download = await pending;
  expect(await readFile(await download.path(), "utf8")).toBe(summary);
  expect(onlineRequests).toEqual([]);
});
