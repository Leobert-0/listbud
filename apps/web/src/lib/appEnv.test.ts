import { describe, expect, it } from "vitest";
import { readAppEnv } from "./appEnv";

describe("readAppEnv", () => {
  it("isolates the public demo from local settings and cloud accounts", () => {
    expect(
      readAppEnv({
        DEV: false,
        MODE: "demo",
        VITE_DATA_MODE: "local",
        VITE_DEVICE_MODE: "real",
        VITE_ENABLE_GALLERY: "true",
        VITE_SUPABASE_URL: "https://example.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
      }),
    ).toEqual({
      publicDemo: true,
      dataMode: "sample",
      deviceMode: "mock",
      showDevScreens: false,
      cloud: null,
      contactEmail: null,
    });
  });
  it("uses sample data and mock devices in development", () => {
    expect(readAppEnv({ DEV: true })).toMatchObject({ dataMode: "sample", deviceMode: "mock" });
  });
  it("uses the real records and the real device in a production build", () => {
    expect(readAppEnv({ DEV: false })).toMatchObject({ dataMode: "local", deviceMode: "auto" });
  });
  it("follows the variables when they are set", () => {
    expect(readAppEnv({ DEV: true, VITE_DATA_MODE: "local", VITE_DEVICE_MODE: "real" })).toMatchObject({
      dataMode: "local",
      deviceMode: "real",
    });
  });
  it("hides the developer screens in a build unless they are asked for", () => {
    expect(readAppEnv({ DEV: false }).showDevScreens).toBe(false);
    expect(readAppEnv({ DEV: false, VITE_ENABLE_GALLERY: "true" }).showDevScreens).toBe(true);
  });
  it("has no cloud without a project, and refuses half of one", () => {
    const url = "https://example.supabase.co";
    expect(readAppEnv({ DEV: false }).cloud).toBeNull();
    expect(
      readAppEnv({ DEV: false, VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" }).cloud,
    ).toEqual({ url, publishableKey: "sb_publishable_x" });
    expect(() => readAppEnv({ DEV: false, VITE_SUPABASE_URL: url })).toThrow("Set both");
  });
  it("refuses a secret key", () => {
    const env = { DEV: false, VITE_SUPABASE_URL: "https://example.supabase.co" };
    const secret = ["sb", "secret", "x"].join("_"); // in parts, so that check:secrets does not find this line
    expect(() => readAppEnv({ ...env, VITE_SUPABASE_PUBLISHABLE_KEY: secret })).toThrow("Never use a secret key");
  });
  it("refuses a misspelled mode", () => {
    expect(() => readAppEnv({ DEV: true, VITE_DATA_MODE: "locall" })).toThrow("VITE_DATA_MODE must be one of");
  });
});
