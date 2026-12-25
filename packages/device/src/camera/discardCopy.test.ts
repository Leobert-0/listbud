import { beforeEach, expect, it, vi } from "vitest";
import { discardCopy, discardForgotten } from "./discardCopy";

const { deleteFile, readdir } = vi.hoisted(() => ({
  deleteFile: vi.fn(async () => undefined),
  readdir: vi.fn(async (): Promise<{ files: unknown[] }> => ({ files: [] })),
}));
vi.mock("@capacitor/filesystem", () => ({
  Directory: { Cache: "CACHE", External: "EXTERNAL" },
  Filesystem: { deleteFile, readdir },
}));
beforeEach(() => vi.clearAllMocks());

const FILES = "https://localhost/_capacitor_file_";
const APP = `${FILES}/data/user/0/com.listbud.app`;

it.each([
  [`${APP}/cache/JPEG_2026%2012.jpg?t=1`, { path: "JPEG_2026 12.jpg", directory: "CACHE" }],
  [
    `${FILES}/storage/emulated/0/Android/data/com.listbud.app/files/Pictures/JPEG_1.jpg`,
    { path: "Pictures/JPEG_1.jpg", directory: "EXTERNAL" },
  ],
])("deletes the copy that the plugin left: %s", async (webPath, copy) => {
  await discardCopy(webPath);
  expect(deleteFile).toHaveBeenCalledExactlyOnceWith(copy);
});

it.each([
  `${FILES}/storage/emulated/0/DCIM/Camera/IMG_1.jpg`,
  `${FILES}/storage/emulated/0/Pictures/IMG_1.jpg`,
  "https://localhost/_capacitor_content_/media/external/images/media/42",
  `${APP}/files/receipts/01K.jpg`,
  `${APP}/cache/../files/receipts/01K.jpg`,
])("never touches %s", async (webPath) => {
  await discardCopy(webPath);
  expect(deleteFile).not.toHaveBeenCalled();
});

it("deletes forgotten photos, but not one that may just have come back from the camera", async () => {
  const before = new Date("2026-12-24T12:00:00Z");
  readdir.mockResolvedValue({
    files: [
      { name: "old.jpg", type: "file", mtime: before.getTime() - 1 },
      { name: "new.jpg", type: "file", mtime: before.getTime() },
      { name: "folder", type: "directory", mtime: 0 },
    ],
  });
  await discardForgotten(before);
  expect(deleteFile).toHaveBeenCalledExactlyOnceWith({ path: "Pictures/old.jpg", directory: "EXTERNAL" });
});

it("does not mind that there is no folder yet", async () => {
  readdir.mockRejectedValue(Object.assign(new Error("missing"), { code: "OS-PLUG-FILE-0008" }));
  await expect(discardForgotten(new Date())).resolves.toBeUndefined();
});
