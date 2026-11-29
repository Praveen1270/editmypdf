import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pages } from "./fixtures.mjs";

async function choosePdf(page) {
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "fixture.pdf", mimeType: "application/pdf", buffer: await pages([390])
  });
}

test("chat extracts local PDF text before an explicitly submitted Gemini request", async ({ page }) => {
  const requests = [];
  await page.route("https://generativelanguage.googleapis.com/**", async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ contentType: "text/event-stream", body: 'data: {"candidates":[{"content":{"parts":[{"text":"Width 390, page 1."}]}}]}\n\n' });
  });
  await page.goto("/chat-with-pdf");
  await page.locator('input[type="password"]').fill("fixture-key");
  await choosePdf(page);
  await page.getByRole("button", { name: "Build Context" }).click();
  const question = page.getByPlaceholder(/ask a question/i);
  await expect(question).toBeVisible();
  expect(requests).toHaveLength(0);
  await question.fill("What width is on page one?");
  await question.press("Enter");
  await expect(page.getByText("Width 390, page 1.", { exact: true })).toBeVisible();
  expect(JSON.stringify(requests)).toContain("Fixture page 1, width 390");
});

test("translation exports returned text after a user request", async ({ page }) => {
  const queries = [];
  await page.route("https://api.mymemory.translated.net/**", async route => {
    queries.push(new URL(route.request().url()).searchParams.get("q"));
    await route.fulfill({ json: { responseStatus: 200, responseData: { translatedText: "Pagina de prueba." } } });
  });
  await page.goto("/translate-pdf");
  await choosePdf(page);
  const run = page.getByRole("button", { name: /translate/i }).last();
  await expect(run).toBeEnabled();
  expect(queries).toHaveLength(0);
  await run.click();
  const link = page.getByRole("button", { name: "Download .txt" });
  await expect(link).toBeVisible();
  expect(queries.join(" ")).toContain("width 390");
  const pending = page.waitForEvent("download");
  await link.click();
  const output = await pending;
  expect(await readFile(await output.path(), "utf8")).toContain("Pagina de prueba.");
});
