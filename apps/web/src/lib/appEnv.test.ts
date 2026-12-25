import { describe, expect, it } from "vitest";
import { readAppEnv } from "./appEnv";

describe("readAppEnv", () => {
  it("uses sample data and mock devices in development", () => {
    expect(readAppEnv({ DEV: true })).toEqual({ dataMode: "sample", deviceMode: "mock" });
  });
  it("detects the device in a production build", () => {
    expect(readAppEnv({ DEV: false }).deviceMode).toBe("auto");
  });
  it("follows the variables when they are set", () => {
    expect(readAppEnv({ DEV: true, VITE_DATA_MODE: "local", VITE_DEVICE_MODE: "real" })).toEqual({
      dataMode: "local",
      deviceMode: "real",
    });
  });
  it("refuses a misspelled mode", () => {
    expect(() => readAppEnv({ DEV: true, VITE_DATA_MODE: "locall" })).toThrow("VITE_DATA_MODE must be one of");
  });
});
