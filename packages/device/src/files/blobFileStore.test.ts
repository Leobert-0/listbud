import { describe, expect, it } from "vitest";
import { createBlobFileStore, createMemoryBlobStorage } from "./blobFileStore";

const photo = new Blob(["photo"], { type: "image/jpeg" });

describe("createBlobFileStore", () => {
  it("returns what was written, and nothing after a delete", async () => {
    const files = createBlobFileStore(createMemoryBlobStorage());
    await files.put("r1", photo);
    const url = await files.url("r1");
    if (!url.ok) throw new Error(url.error.code);
    expect(await (await fetch(url.data)).text()).toBe("photo");
    URL.revokeObjectURL(url.data);

    await files.delete("r1");
    const missing = await files.url("r1");
    expect(!missing.ok && missing.error.code).toBe("not-found");
  });

  it("says that the device is full", async () => {
    const full = async () => {
      throw new DOMException("No space", "QuotaExceededError");
    };
    const files = createBlobFileStore({ ...createMemoryBlobStorage(), put: full });
    const result = await files.put("r1", photo);
    expect(!result.ok && result.error).toMatchObject({ code: "storage-full", messageKey: "errors:files.storageFull" });
  });
});
