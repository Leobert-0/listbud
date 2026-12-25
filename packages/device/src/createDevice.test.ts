import { describe, expect, it, vi } from "vitest";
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
    expect((await notifications.replaceScheduled([])).ok).toBe(false);
  });
});

describe("mocks", () => {
  it("returns a sample photo", async () => {
    const photo = new Blob(["sample"]);
    expect(await createMockCamera(async () => photo).take()).toEqual({ ok: true, data: { blob: photo } });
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
