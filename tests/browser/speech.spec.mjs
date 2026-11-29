import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pages } from "./fixtures.mjs";

test("read-aloud dispatches extracted text and exports its script", async ({ page }) => {
  await page.addInitScript(() => {
    const calls = [];
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => [],
      speak(utterance) { this.last = utterance; calls.push(utterance.text); },
      pause() { calls.push("pause"); },
      resume() { calls.push("resume"); },
      cancel() { calls.push("cancel"); },
    });
    Object.defineProperty(window, "speechSynthesis", { value: synth });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: class {
      constructor(text) { this.text = text; }
    } });
    window.speechCalls = calls;
  });
  await page.goto("/pdf-to-audio");
  await page.locator('input[type=file]').setInputFiles({
    name: "speech.pdf", mimeType: "application/pdf", buffer: await pages([329, 431]),
  });
  await page.getByRole("button", { name: "Play Page 1" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page.evaluate(() => window.speechSynthesis.last.onend());
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const calls = await page.evaluate(() => window.speechCalls);
  expect(calls.slice(-5)).toEqual(["Fixture page 1, width 329", "pause", "resume", "Fixture page 2, width 431", "cancel"]);
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Script" }).click();
  const text = await readFile(await (await event).path(), "utf8");
  expect(text).toBe("--- Page 1 ---\nFixture page 1, width 329\n\n--- Page 2 ---\nFixture page 2, width 431");
});
