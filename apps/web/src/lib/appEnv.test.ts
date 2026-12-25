import { describe, expect, it } from "vitest";
import { readAppEnv } from "./appEnv";

describe("readAppEnv", () => {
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
  it("refuses a misspelled mode", () => {
    expect(() => readAppEnv({ DEV: true, VITE_DATA_MODE: "locall" })).toThrow("VITE_DATA_MODE must be one of");
  });
});
