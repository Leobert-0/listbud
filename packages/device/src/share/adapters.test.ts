import { beforeEach, describe, expect, it, vi } from "vitest";
import { nativeShare } from "./adapters";

const plugins = vi.hoisted(() => ({ rmdir: vi.fn(), writeFile: vi.fn(), share: vi.fn() }));
vi.mock("@capacitor/filesystem", () => ({
  Directory: { Cache: "CACHE" },
  Filesystem: { rmdir: plugins.rmdir, writeFile: plugins.writeFile },
}));
vi.mock("@capacitor/share", () => ({ Share: { share: plugins.share } }));
vi.mock("../files/toBase64", () => ({ toBase64: async () => "cGhvdG8=" }));

const photo = new Blob(["photo"]);

describe("nativeShare", () => {
  beforeEach(() => {
    plugins.rmdir.mockReset().mockRejectedValue(new Error("Folder does not exist"));
    plugins.writeFile.mockReset().mockResolvedValue({ uri: "file:///cache/shared/receipt.jpg" });
    plugins.share.mockReset().mockResolvedValue({});
  });

  it("deletes the copy of last time, writes one and shares it", async () => {
    expect((await nativeShare.file("receipt.jpg", photo)).ok).toBe(true);
    expect(plugins.rmdir).toHaveBeenCalledExactlyOnceWith({ path: "shared", directory: "CACHE", recursive: true });
    expect(plugins.writeFile.mock.calls[0]?.[0]).toMatchObject({ path: "shared/receipt.jpg", directory: "CACHE" });
    expect(plugins.share).toHaveBeenCalledExactlyOnceWith({ files: ["file:///cache/shared/receipt.jpg"] });
  });

  it("takes a closed share sheet for an answer, and reports a real failure", async () => {
    plugins.share.mockRejectedValueOnce(new Error("Share canceled"));
    expect((await nativeShare.file("receipt.jpg", photo)).ok).toBe(true);
    plugins.writeFile.mockRejectedValueOnce(new Error("No space"));
    const failed = await nativeShare.file("receipt.jpg", photo);
    expect(!failed.ok && failed.error.messageKey).toBe("errors:share.failed");
  });

  it("shares and copies words", async () => {
    expect((await nativeShare.text("K7M2P 9X4QR")).ok).toBe(true);
    expect(plugins.share).toHaveBeenCalledExactlyOnceWith({ text: "K7M2P 9X4QR" });
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("Not allowed"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect((await nativeShare.copy("K7M2P 9X4QR")).ok).toBe(true);
    const failed = await nativeShare.copy("K7M2P 9X4QR");
    expect(!failed.ok && failed.error.messageKey).toBe("errors:share.notCopied");
    vi.unstubAllGlobals();
  });
});
