import { expect, test } from "@playwright/test";
import { pages } from "./fixtures.mjs";

const codes = ["en", "es", "fr", "de", "zh", "ja", "hi", "te", "ta", "bho", "mai", "kn", "vi", "ar", "ko", "ur", "pl", "pt"];

test.describe("browser language defaults", () => {
  test.use({ locale: "es-MX" });

  test("uses the browser language without showing a page language selector", async ({ page }) => {
    await page.goto("/merge-pdf");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Combinar PDF");
    await expect(page.locator("header select")).toHaveCount(0);
  });
});

test("localizes tool interactions using an existing saved language", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("editmypdf-language", "es"));
  await page.goto("/merge-pdf");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Combinar PDF");
  await expect(page.locator("input[type=file]")).toHaveAttribute("aria-label", "Soltar los PDF aquí");
  await page.getByRole("button", { name: "Buscar herramientas" }).click();
  await page.getByRole("combobox", { name: "Buscar herramientas" }).fill("combinar pdf");
  await expect(page.getByRole("option", { name: /Combinar PDF/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("input[type=file]").setInputFiles([
    { name: "a.pdf", mimeType: "application/pdf", buffer: await pages([320]) },
    { name: "b.pdf", mimeType: "application/pdf", buffer: await pages([420]) },
  ]);
  await expect(page.getByText("a.pdf", { exact: true })).toBeVisible();
});

test("restores an existing right-to-left preference on reload", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("editmypdf-language", "ar"));
  await page.goto("/merge-pdf");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("دمج PDF");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("includes all requested source and target languages in Translate PDF", async ({ page }) => {
  await page.goto("/translate-pdf");
  await page.locator("input[type=file]").setInputFiles({
    name: "translation.pdf", mimeType: "application/pdf", buffer: await pages([320]),
  });
  for (const label of ["Source Language", "Target Language"]) {
    const select = page.getByLabel(label, { exact: true });
    await expect(select).toBeVisible();
    const available = await select.locator("option").evaluateAll(options => options.map(option => option.value));
    expect(available).toEqual(expect.arrayContaining([...codes, "it", "ru", "nl"]));
  }
});

test("passes the selected language name to the document translation service", async ({ page }) => {
  const translation = "अहाँक दस्तावेज तैयार अछि।";
  await page.route("https://generativelanguage.googleapis.com/**", async route => {
    const body = route.request().postDataJSON();
    expect(body.systemInstruction.parts[0].text).toContain("from English into Maithili");
    await route.fulfill({
      contentType: "text/event-stream",
      body: "data: " + JSON.stringify({ candidates: [{ content: { parts: [{ text: translation }] } }] }) + "\n\n",
    });
  });

  await page.goto("/translate-pdf");
  await page.locator("input[type=file]").setInputFiles({
    name: "translation.pdf", mimeType: "application/pdf", buffer: await pages([320]),
  });
  await page.getByLabel("Target Language").selectOption("mai");
  await page.locator("input[type=password]").fill("test-key");
  await page.getByRole("button", { name: "Translate PDF Documents" }).click();
  await expect(page.locator("textarea").nth(1)).toHaveValue(translation);
});
