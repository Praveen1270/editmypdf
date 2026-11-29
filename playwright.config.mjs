import { defineConfig } from "@playwright/test";

const external = process.env.PDFKIT_TEST_URL;
const url = external || "http://127.0.0.1:3197";

export default defineConfig({
  testDir: "./tests/browser",
  outputDir: ".audit/playwright",
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: { baseURL: url, serviceWorkers: "block", trace: "retain-on-failure", actionTimeout: 20_000 },
  projects: ["chromium", "firefox", "webkit"].map(browserName => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: external ? undefined : {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3197",
    url,
    timeout: 120_000,
  },
});
