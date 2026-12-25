import { fileURLToPath } from "node:url";
import preset from "@listbud/vitest-config/react";
import { mergeConfig } from "vitest/config";

export default mergeConfig(preset, {
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Typing into a whole app takes seconds on a busy computer.
  test: { testTimeout: 15_000, include: ["src/**/*.test.{ts,tsx}"], setupFiles: ["src/test/setup.ts"] },
});
