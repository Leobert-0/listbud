import { defineConfig } from "@playwright/test";

const PORT = 4173;

/** The built app, because only a build has the service worker that opens it without a connection. */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // The Chrome of this computer, so no browser has to be downloaded.
    channel: "chrome",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    locale: "en-PH",
    timezoneId: "Asia/Manila",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `bun run build && bun run preview --port ${PORT} --strictPort`,
    // The real browser adapters: the mock device always says that there is a connection.
    env: { VITE_DEVICE_MODE: "auto", VITE_DATA_MODE: "local", VITE_ENABLE_GALLERY: "true" },
    url: `http://localhost:${PORT}`,
    // A server that is already there may hold an older build or sample data.
    reuseExistingServer: false,
  },
});
