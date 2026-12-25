import { afterEach, describe, expect, it, vi } from "vitest";
import { fitLongestSide, fitShortestSide } from "./fitImage";
import { MAX_FILE_BYTES } from "./prepareImage";
import { prepareReceipt } from "./prepareReceipt";

afterEach(() => vi.unstubAllGlobals());

// The pixels are checked in a real browser, in apps/web/tests/e2e/receiptImage.spec.ts.
describe("the size of an image", () => {
  it("keeps the shape and never grows", () => {
    expect(fitLongestSide({ width: 4000, height: 3000 }, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitLongestSide({ width: 3000, height: 4000 }, 2000)).toEqual({ width: 1500, height: 2000 });
    expect(fitLongestSide({ width: 800, height: 600 }, 2000)).toEqual({ width: 800, height: 600 });
    expect(fitLongestSide({ width: 9000, height: 2 }, 2000)).toEqual({ width: 2000, height: 1 });
  });
  it("keeps a long receipt wide enough in its thumbnail", () => {
    expect(fitShortestSide({ width: 640, height: 2000 }, 320)).toEqual({ width: 320, height: 1000 });
  });
});

describe("a PDF", () => {
  it("is kept as it is, whatever type came with it", async () => {
    const result = await prepareReceipt(new Blob(["%PDF-1.7 bill"], { type: "" }));
    if (!result.ok) throw new Error(result.error.code);
    expect(result.data).toMatchObject({ mimeType: "application/pdf", thumbnail: null, width: null, height: null });
    expect(result.data.file.type).toBe("application/pdf");
    expect(await result.data.file.text()).toBe("%PDF-1.7 bill");
  });
  it("may have 5 MB and not a byte more", async () => {
    const pdfOf = (bytes: number) => new Blob(["%PDF-", new Uint8Array(bytes - 5)]);
    expect((await prepareReceipt(pdfOf(MAX_FILE_BYTES))).ok).toBe(true);
    const tooLarge = await prepareReceipt(pdfOf(MAX_FILE_BYTES + 1));
    expect(!tooLarge.ok && tooLarge.error.messageKey).toBe("errors:files.pdfTooLarge");
  });
});

it("says so when a file is not a photo, even when it claims to be one", async () => {
  vi.stubGlobal("createImageBitmap", async () => {
    throw new DOMException("The source image could not be decoded.", "InvalidStateError");
  });
  const result = await prepareReceipt(new Blob(["hello"], { type: "image/jpeg" }));
  expect(!result.ok && result.error).toMatchObject({ code: "invalid-data", messageKey: "errors:files.notAPhoto" });
});
