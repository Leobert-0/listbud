import preset from "@listbud/vitest-config/node";
import { mergeConfig } from "vitest/config";

export default mergeConfig(preset, { test: { include: ["tests/**/*.test.ts"] } });
