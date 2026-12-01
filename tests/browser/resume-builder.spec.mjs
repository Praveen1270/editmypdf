import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

test("resume edits survive template changes, pagination, reload and TeX backup import", async ({
  page,
}) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function download(name) {
    const pending = page.waitForEvent("download");
    await button(name).click();
    return readFile(await (await pending).path());
  }

  await page.addInitScript(() => {
    window.print = () => {};
  });
  await page.goto("/latex-resume");
  await page.getByRole("button", { name: /Designer.*portfolio/i }).click();
  await page.getByLabel("Full name", { exact: true }).fill("QA Designer");
  await button("Design").click();
  await page.getByLabel("Paper", { exact: true }).selectOption("US Letter");
  await button("Additional").click();
  await button("Add section").click();
  await page.getByLabel("Heading", { exact: true }).fill("Publications");
  await page
    .getByLabel("Detail", { exact: true })
    .fill("Reviewed article on accessible design.\n".repeat(85));
  await button("Duplicate").click();
  await expect(button("Duplicate")).toHaveCount(2);
  await button("Undo").click();
  await expect(button("Duplicate")).toHaveCount(1);
  const pdf = await PDFDocument.load(await download("Download PDF"));
  expect(pdf.getPageCount()).toBeGreaterThan(1);
  expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  await page.getByText("Export & import", { exact: true }).click();
  expect((await download("Download plain text")).toString()).toContain(
    "Publications",
  );
  await button("Print / Save PDF").click();
  const printed = page.frameLocator("iframe[srcdoc]");
  await expect(printed.locator("svg")).toHaveCount(pdf.getPageCount());
  await expect(printed.getByText("QA Designer", { exact: true })).toBeVisible();
  const tex = await download("Download LaTeX");
  const backup = JSON.parse(await download("Download backup"));
  expect(backup.template).toBe("Sidebar");
  await page.reload();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "QA Designer",
  );
  await button("Change starter").click();
  page.on("dialog", (dialog) => dialog.accept());
  await button("Start blank").click();
  await page.getByLabel("Import resume", { exact: true }).setInputFiles({
    name: "restore.tex",
    mimeType: "text/plain",
    buffer: tex,
  });
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "QA Designer",
  );
  await button("Additional").click();
  await expect(page.getByLabel("Heading", { exact: true })).toHaveValue(
    "Publications",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Preview").click();
  await expect(page.locator("canvas")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
