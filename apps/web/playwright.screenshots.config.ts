import { defineConfig } from "@playwright/test";
import type { ScreenshotOptions } from "./tests/screenshots/scenes";

const PORT = 4174;
/** Apart from `dist`, so that invented records never get into an app that somebody installs. */
const OUT = "node_modules/.cache/listbud-screenshots";

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const wide = { viewport: { width: 1440, height: 900 } };

/** The screenshots of item 62, in `screenshots/`. Sample data and mock devices, on 25 December 2026. */
export default defineConfig<ScreenshotOptions>({
  testDir: "tests/screenshots",
  outputDir: "test-results/screenshots",
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    timezoneId: "Asia/Manila",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
  projects: [
    { name: "phone-en", use: { ...phone, language: "en", size: "phone", locale: "en-PH" } },
    { name: "phone-fil", use: { ...phone, language: "fil", size: "phone", locale: "fil-PH" } },
    { name: "wide-en", use: { ...wide, language: "en", size: "wide", locale: "en-PH" } },
    { name: "wide-fil", use: { ...wide, language: "fil", size: "wide", locale: "fil-PH" } },
  ],
  webServer: {
    command: `bun run vite build --outDir ${OUT} --emptyOutDir && bun run vite preview --outDir ${OUT} --port ${PORT} --strictPort`,
    env: { VITE_DEVICE_MODE: "mock", VITE_DATA_MODE: "sample" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
