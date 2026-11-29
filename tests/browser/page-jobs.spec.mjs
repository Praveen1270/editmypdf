import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import { pages } from "./fixtures.mjs";

test("organizer validates PDF signatures, limits previews and retries a cancelled export", async ({ page }) => {
  await page.goto("/organize-pdf");
  const input = page.locator('input[type="file"]').first();
  await input.setInputFiles({ name: "renamed.pdf", mimeType: "application/pdf", buffer: Buffer.from("plain text") });
  await expect(page.getByRole("alert").filter({ hasText: "valid PDF header" })).toBeVisible();
  const widths = Array.from({ length: 25 }, (_, i) => 320 + i);
  await input.setInputFiles({ name: "grouped.pdf", mimeType: "application/pdf", buffer: await pages(widths) });
  await expect(page.getByRole("button", { name: /Move page .* later/ })).toHaveCount(12);
  await page.getByRole("button", { name: "Next pages" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Pages 13–24 of 25" })).toBeVisible();
  await page.getByRole("button", { name: "Move page 13 earlier" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Pages 1–12 of 25" })).toBeVisible();

  // Act on the first busy render, including on fast machines where a small PDF finishes in milliseconds.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const status = Array.from(document.querySelectorAll("span")).find(el => el.textContent.includes("Compiling organized PDF"));
      if (!status) return;
      observer.disconnect();
      Array.from(document.querySelectorAll("button")).find(button => button.textContent.trim() === "Cancel").click();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  const save = page.getByRole("button", { name: /save organized pdf/i });
  await save.click();
  await expect(save).toBeEnabled();
  await save.click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /^download pdf$/i }).click();
  const download = await downloadPromise;
  const output = await PDFDocument.load(await readFile(await download.path()));
  [widths[11], widths[12]] = [widths[12], widths[11]];
  expect(output.getPages().map(p => p.getWidth())).toEqual(widths);
});
