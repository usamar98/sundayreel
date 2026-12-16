import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.ts$/,
  timeout: 180000,
  expect: { timeout: 16000 },
  workers: 1,
  use: {
    baseURL: process.env.BASE || "http://127.0.0.1:3210",
    channel: process.env.CHANNEL || "chrome",
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    trace: "off",
  },
});
