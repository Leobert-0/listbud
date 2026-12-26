import { afterEach, describe, expect, it, vi } from "vitest";
import { createMockCamera } from "./camera/adapters";
import { createDevice } from "./createDevice";
import { createMockNetwork } from "./network/adapters";

describe("createDevice", () => {
  it("uses mocks when asked and browser adapters outside Android", () => {
    expect(createDevice("mock").kind).toBe("mock");
    expect(createDevice("auto").kind).toBe("web");
  });
  it("does not promise notifications in a browser", async () => {
    const { notifications } = createDevice("real");
    expect(await notifications.canNotify()).toEqual({ ok: true, data: false });
    expect((await notifications.replaceScheduled([], "Reminders")).ok).toBe(false);
  });
});

describe("keepRecords", () => {
  const { system } = createDevice("real");
  afterEach(() => vi.unstubAllGlobals());

  it("asks once, and not again when the records are already safe", async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal("navigator", { storage: { persisted: async () => false, persist } });
    expect(await system.keepRecords()).toBe(true);
    vi.stubGlobal("navigator", { storage: { persisted: async () => true, persist } });
    expect(await system.keepRecords()).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });
  it("says no when the browser refuses, fails or does not know it", async () => {
    vi.stubGlobal("navigator", { storage: { persist: async () => false } });
    expect(await system.keepRecords()).toBe(false);
    vi.stubGlobal("navigator", { storage: { persist: () => Promise.reject(new Error("no")) } });
    expect(await system.keepRecords()).toBe(false);
    vi.stubGlobal("navigator", {});
    expect(await system.keepRecords()).toBe(false);
  });
});

describe("mocks", () => {
  it("returns a sample photo", async () => {
    const photo = new Blob(["sample"]);
    expect(await createMockCamera(async () => photo).take()).toEqual({
      ok: true,
      data: { blob: photo, discard: expect.any(Function) },
    });
  });
  it("tells listeners when the network changes, until they stop", () => {
    const network = createMockNetwork();
    const listener = vi.fn();
    const stop = network.onChange(listener);
    network.set({ connected: false, connection: "none" });
    stop();
    network.set({ connected: true, connection: "wifi" });
    expect(listener).toHaveBeenCalledExactlyOnceWith({ connected: false, connection: "none" });
  });
});
