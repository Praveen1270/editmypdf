import { test, expect } from "@playwright/test";

test("local processing engine output checks", async ({ page }, testInfo) => {
  test.skip(process.env.PDFKIT_PRODUCTION === "1", "The internal harness is development-only");
  test.setTimeout(480_000);
  await page.route("https://**.clarity.ms/**", route => route.abort());
  await page.goto("/tool-test", { timeout: 180_000, waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Switch to .* theme/ }).first().waitFor({ timeout: 90_000 });
  const run = page.getByRole("button", { name: "Run browser checks" });
  await run.click();
  await expect(run).toBeDisabled();
  try {
    await expect(page.getByRole("status").filter({ hasText: /Complete|Setup failed/i })).toBeVisible({ timeout: 270_000 });
  } finally {
    const rows = await page.locator("tbody tr").evaluateAll(trs => trs.map(tr => {
      const [tool, result, detail] = Array.from(tr.cells, td => td.textContent);
      return { tool, passed: result === "PASS", detail };
    }));
    await testInfo.attach("engine-results", { body: JSON.stringify(rows), contentType: "application/json" });
  }
  await expect(page.getByRole("status").filter({ hasText: /Complete/i })).toBeVisible();
  expect(await page.getByRole("row").filter({ has: page.getByRole("cell", { name: "FAIL", exact: true }) }).allTextContents()).toEqual([]);
  expect(await page.getByRole("cell", { name: "PASS", exact: true }).count()).toBeGreaterThanOrEqual(86);
});
