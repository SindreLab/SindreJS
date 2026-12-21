import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const url = process.env.SINDRE_UI_URL ?? "http://127.0.0.1:6128";
export default defineConfig({
  testDir: ".",
  testMatch: /\.pw\.ts$/,
  workers: 1,
  timeout: 35000,
  retries: 0,
  use: {
    baseURL: url,
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    channel: process.env.SINDRE_UI_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  outputDir: "../../.ui-artifacts/test-results",
  reporter: "list",
  webServer: process.env.SINDRE_UI_URL
    ? undefined
    : {
        command: "bun run storybook:test-server",
        cwd: fileURLToPath(new URL("../../", import.meta.url)),
        url: url + "/index.json",
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
        env: { STORYBOOK_DISABLE_TELEMETRY: "1" },
      },
});
