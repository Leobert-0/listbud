import { defineConfig } from "vitest/config";

/** For packages without UI. */
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    restoreMocks: true,
  },
});
