import { ok } from "@homeledger/domain";
import { chooseReceiptPhoto, takeReceiptPhoto } from "./capturePhoto";
import { drawSampleReceipt } from "./drawSampleReceipt";
import { onRestoredPhoto } from "./restoredPhoto";
import type { CameraAdapter } from "./types";

const neverRestored: CameraAdapter["onRestored"] = () => () => undefined;

export const nativeCamera: CameraAdapter = {
  take: takeReceiptPhoto,
  choose: chooseReceiptPhoto,
  onRestored: onRestoredPhoto,
};

/** The same plugin, which opens a file input in a browser. A page is not closed while it is open. */
export const webCamera: CameraAdapter = {
  take: takeReceiptPhoto,
  choose: chooseReceiptPhoto,
  onRestored: neverRestored,
};

export function createMockCamera(makePhoto: () => Promise<Blob> = drawSampleReceipt): CameraAdapter {
  const pick = async () => ok({ blob: await makePhoto() });
  return { take: pick, choose: pick, onRestored: neverRestored };
}
