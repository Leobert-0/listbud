import { defineConfig } from "vitest/config";

/** For packages with components. The package itself installs jsdom. */
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
