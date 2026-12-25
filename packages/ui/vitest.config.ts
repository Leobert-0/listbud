import preset from "@listbud/vitest-config/node";
import { mergeConfig } from "vitest/config";

/** Vitest empties CSS files unless told otherwise, and the cn() test reads tokens.css. */
export default mergeConfig(preset, { test: { css: true } });
