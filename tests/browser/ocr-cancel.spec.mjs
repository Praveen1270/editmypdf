import { test, expect } from "@playwright/test";
import { pages } from "./fixtures.mjs";

test("cancel OCR and retry with the selected document", async ({ page }) => {
  await page.goto("/ocr-pdf");
  await page.locator('input[type=file]').setInputFiles({
    name: "scan.pdf", mimeType: "application/pdf", buffer: await pages([420]),
  });
  await page.getByRole("button", { name: "Run OCR" }).click();
  await page.getByRole("button", { name: "Cancel OCR" }).click();
  const run = page.getByRole("button", { name: "Run OCR" });
  await expect(run).toBeEnabled();
  await expect(page.getByText("scan.pdf", { exact: true }).first()).toBeVisible();
  // A new run with different settings must reach its own validation and must never show the aborted result.
  await page.getByRole("spinbutton", { name: "Resolution in DPI" }).fill("1");
  await run.click();
  await expect(page.getByRole("alert").filter({ hasText: "between 36 and 600 DPI" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Download", exact: true })).toHaveCount(0);
});
