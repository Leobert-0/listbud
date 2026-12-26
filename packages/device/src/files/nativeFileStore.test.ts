import { Filesystem } from "@capacitor/filesystem";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nativeFileStore } from "./nativeFileStore";

vi.mock("@capacitor/filesystem", () => ({
  Directory: { Data: "DATA" },
  Filesystem: { writeFile: vi.fn(), deleteFile: vi.fn(), stat: vi.fn() },
}));
// It reads the blob with a FileReader, which only a browser has.
vi.mock("./toBase64", () => ({ toBase64: async () => "cGhvdG8=" }));

const failure = (code: string, message: string) => Object.assign(new Error(message), { code });
const photo = new Blob(["photo"], { type: "image/jpeg" });

describe("nativeFileStore on a full phone", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it.each([
    [
      "the photo",
      failure("OS-PLUG-FILE-0013", "'writeFile' failed with: write failed: ENOSPC (No space left on device)"),
    ],
    ["the folder", failure("OS-PLUG-FILE-0011", "Missing parent directory")],
  ])("says so when there is no space for %s, and leaves no half photo", async (_what, cause) => {
    vi.mocked(Filesystem.writeFile).mockRejectedValue(cause);
    expect(await nativeFileStore.put("one", photo)).toMatchObject({
      ok: false,
      error: { code: "storage-full", messageKey: "errors:files.storageFull" },
    });
    expect(Filesystem.deleteFile).toHaveBeenCalledWith({ path: "receipts/one.jpg", directory: "DATA" });
  });

  it("does not blame the space for another failure", async () => {
    vi.mocked(Filesystem.writeFile).mockRejectedValue(failure("OS-PLUG-FILE-0013", "write failed: EIO"));
    expect(await nativeFileStore.put("one", photo)).toMatchObject({ ok: false, error: { code: "unknown" } });
  });
});
