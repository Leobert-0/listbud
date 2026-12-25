import { Camera } from "@capacitor/camera";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { chooseReceiptPhoto, takeReceiptPhoto } from "./capturePhoto";

vi.mock("@capacitor/camera", () => ({
  Camera: { getPhoto: vi.fn(), chooseFromGallery: vi.fn() },
  CameraResultType: { Uri: "uri" },
  CameraSource: { Camera: "CAMERA" },
}));

const photoUrl = "data:image/jpeg;base64,AAAA";
const mockPhoto = (webPath?: string) => ({ webPath }) as unknown as Awaited<ReturnType<typeof Camera.getPhoto>>; // only the field the wrapper reads

beforeEach(() => vi.clearAllMocks());

describe("takeReceiptPhoto", () => {
  it("returns the photo and never saves it to the phone's gallery", async () => {
    vi.mocked(Camera.getPhoto).mockResolvedValue(mockPhoto(photoUrl));
    const result = await takeReceiptPhoto();
    expect(result.ok && result.data.blob.type).toBe("image/jpeg");
    expect(Camera.getPhoto).toHaveBeenCalledWith(expect.objectContaining({ saveToGallery: false }));
  });

  it.each([
    [takeReceiptPhoto, new Error("User cancelled photos app")],
    [chooseReceiptPhoto, new Error("User cancelled photos app")],
    [chooseReceiptPhoto, Object.assign(new Error("Nothing chosen"), { code: "OS-PLUG-CAMR-0020" })],
  ])("treats closing the camera or the picker as cancelled: %o", async (pick, cause) => {
    vi.mocked(Camera.getPhoto).mockRejectedValue(cause);
    vi.mocked(Camera.chooseFromGallery).mockRejectedValue(cause);
    const result = await pick();
    expect(!result.ok && result.error.code).toBe("cancelled");
  });

  it("knows when the person did not allow the camera", async () => {
    vi.mocked(Camera.getPhoto).mockRejectedValue(new Error("User denied access to camera"));
    const result = await takeReceiptPhoto();
    expect(!result.ok && result.error.code).toBe("permission-denied");
  });

  it("reports any other failure as unavailable", async () => {
    vi.mocked(Camera.getPhoto).mockRejectedValue(Object.assign(new Error("No camera"), { code: "OS-PLUG-CAMR-0007" }));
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
