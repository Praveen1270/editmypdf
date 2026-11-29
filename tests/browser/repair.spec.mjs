import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { encryptPDF } from "@pdfsmaller/pdf-encrypt";
import { pages } from "./fixtures.mjs";

test("repair recovers pages after a missing cross-reference table and rejects encrypted input", async ({ page }) => {
  const original = await pages([380, 510]);
  const plain = Buffer.from(await (await PDFDocument.load(original)).save({ useObjectStreams: false }));
  const xref = plain.indexOf(Buffer.from("\nxref\n"));
  expect(xref).toBeGreaterThan(0);
  await page.goto("/repair-pdf");
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({ name: "damaged.pdf", mimeType: "application/pdf", buffer: plain.subarray(0, xref) });
  await page.getByRole("button", { name: "Repair PDF", exact: true }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const download = await pending;
  const recovered = await PDFDocument.load(await readFile(await download.path()));
  expect(recovered.getPages().map(p => p.getWidth())).toEqual([380, 510]);

  await page.getByRole("button", { name: "Start Again" }).click();
  const encrypted = Buffer.from(await encryptPDF(original, "example-password", { algorithm: "AES-256" }));
  await input.setInputFiles({ name: "locked.pdf", mimeType: "application/pdf", buffer: encrypted });
  await page.getByRole("button", { name: "Repair PDF", exact: true }).click();
  await expect(page.getByText("Unlock this PDF with its password before repairing it.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download", exact: true })).toHaveCount(0);
});
