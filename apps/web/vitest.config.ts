import { fileURLToPath } from "node:url";
import preset from "@listbud/vitest-config/react";
import { mergeConfig } from "vitest/config";

export default mergeConfig(preset, {
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.{ts,tsx}"], setupFiles: ["src/test/setup.ts"] },
});
