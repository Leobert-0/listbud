import { Camera } from "@capacitor/camera";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { chooseReceiptPhoto, takeReceiptPhoto } from "./capturePhoto";

vi.mock("@capacitor/camera", () => ({ Camera: { takePhoto: vi.fn(), chooseFromGallery: vi.fn() } }));

const photoUrl = "data:image/jpeg;base64,AAAA";
const mockPhoto = (webPath?: string) => ({ webPath }) as unknown as Awaited<ReturnType<typeof Camera.takePhoto>>; // only the field the wrapper reads

beforeEach(() => vi.clearAllMocks());

describe("takeReceiptPhoto", () => {
  it("returns the photo and never saves it to the phone's gallery", async () => {
    vi.mocked(Camera.takePhoto).mockResolvedValue(mockPhoto(photoUrl));
    const result = await takeReceiptPhoto();
    expect(result.ok && result.data.blob.type).toBe("image/jpeg");
    expect(Camera.takePhoto).toHaveBeenCalledWith(expect.objectContaining({ saveToGallery: false }));
  });

  it.each([
    ["Android", Object.assign(new Error("Couldn't take photo"), { code: "OS-PLUG-CAMR-0006" })],
    ["a browser", new Error("User cancelled photos app")],
  ])("treats closing the camera on %s as cancelled", async (_, cause) => {
    vi.mocked(Camera.takePhoto).mockRejectedValue(cause);
    const result = await takeReceiptPhoto();
    expect(!result.ok && result.error.code).toBe("cancelled");
  });

  it("reports any other failure as unavailable", async () => {
    vi.mocked(Camera.takePhoto).mockRejectedValue(Object.assign(new Error("No camera"), { code: "OS-PLUG-CAMR-0007" }));
    const result = await takeReceiptPhoto();
    expect(!result.ok && result.error).toMatchObject({ code: "device-unavailable", context: "[device/camera.take]" });
  });
});

describe("chooseReceiptPhoto", () => {
  it("says so when the picker returns nothing", async () => {
    vi.mocked(Camera.chooseFromGallery).mockResolvedValue({ results: [] });
    const result = await chooseReceiptPhoto();
    expect(!result.ok && result.error.code).toBe("not-found");
  });
});
