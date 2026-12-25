import { App } from "@capacitor/app";
import type { Result } from "@listbud/domain";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findWebPath, onRestoredPhoto } from "./restoredPhoto";
import type { PickedImage } from "./types";

type RestoredEvent = {
  pluginId: string;
  methodName: string;
  success: boolean;
  data?: unknown;
  error?: { message: string };
};

const remove = vi.fn(async () => undefined);
let emit: (event: RestoredEvent) => void = () => undefined;

vi.mock("@capacitor/app", () => ({
  App: {
    addListener: vi.fn(async (_: string, listener: (event: RestoredEvent) => void) => {
      emit = listener;
      return { remove };
    }),
  },
}));

const nextPhoto = (event: RestoredEvent) =>
  new Promise<Result<PickedImage>>((resolve) => {
    onRestoredPhoto(resolve);
    emit(event);
  });

beforeEach(() => vi.clearAllMocks());

describe("findWebPath", () => {
  it("reads both shapes the camera returns", () => {
    expect(findWebPath({ webPath: "a" })).toBe("a");
    expect(findWebPath({ results: [{ webPath: "b" }] })).toBe("b");
  });
  it.each([undefined, null, "text", {}, { results: [] }, { webPath: 3 }])("finds nothing in %j", (data) => {
    expect(findWebPath(data)).toBeUndefined();
  });
});

describe("onRestoredPhoto", () => {
  it("hands over the photo that arrived after a restart", async () => {
    const data = { webPath: "data:image/jpeg;base64,AAAA" };
    const result = await nextPhoto({ pluginId: "Camera", methodName: "getPhoto", success: true, data });
    expect(result.ok && result.data.blob.type).toBe("image/jpeg");
  });
  it.each([
    ["User cancelled photos app", "cancelled"],
    ["Unable to process image, file not found on disk", "device-unavailable"],
  ])("reports a restart without a photo: %s", async (message, code) => {
    const result = await nextPhoto({ pluginId: "Camera", methodName: "getPhoto", success: false, error: { message } });
    expect(!result.ok && result.error.code).toBe(code);
  });
  it("ignores other plugins and stops listening when asked", async () => {
    const listener = vi.fn();
    const stop = onRestoredPhoto(listener);
    emit({ pluginId: "Share", methodName: "share", success: true });
    stop();
    await vi.waitFor(() => expect(remove).toHaveBeenCalledOnce());
    expect(App.addListener).toHaveBeenCalledWith("appRestoredResult", expect.any(Function));
    expect(listener).not.toHaveBeenCalled();
  });
});
