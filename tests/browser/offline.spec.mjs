import { test, expect } from "@playwright/test";

// Exercise a deployed service worker with a fresh profile on a secure loopback origin.
test("a visited page opens offline without precaching the PDF engine on first visit", async ({ browser, browserName }) => {
  test.skip(process.env.PDFKIT_PRODUCTION !== "1" || browserName !== "chromium", "Production Chromium service-worker integration");
  const context = await browser.newContext({ serviceWorkers: "allow" });
  try {
    const page = await context.newPage();
    const base = process.env.PDFKIT_TEST_URL;
    await page.goto(base + "/");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    expect(await page.evaluate(async () => Boolean(await caches.match("/pdf.worker.min.mjs")))).toBe(false);
    await page.goto(base + "/privacy-policy");
    await expect(page.getByRole("heading", { name: "Privacy policy", exact: true })).toBeVisible();
    await page.waitForFunction(async () => Boolean(await caches.match("/privacy-policy")));
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Privacy policy", exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
