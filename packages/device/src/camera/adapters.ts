import { ok } from "@listbud/domain";
import { chooseReceiptPhoto, takeReceiptPhoto } from "./capturePhoto";
import { discardForgotten } from "./discardCopy";
import { drawSampleReceipt } from "./drawSampleReceipt";
import { onRestoredPhoto } from "./restoredPhoto";
import type { CameraAdapter } from "./types";

const nothingToDiscard: CameraAdapter["discardForgotten"] = async () => undefined;
const neverRestored: CameraAdapter["onRestored"] = () => () => undefined;

export const nativeCamera: CameraAdapter = {
  take: takeReceiptPhoto,
  choose: chooseReceiptPhoto,
  discardForgotten,
  onRestored: onRestoredPhoto,
};

/** The same plugin, which opens a file input in a browser. A page is not closed while it is open. */
export const webCamera: CameraAdapter = {
  take: takeReceiptPhoto,
  choose: chooseReceiptPhoto,
  discardForgotten: nothingToDiscard,
  onRestored: neverRestored,
};

export function createMockCamera(makePhoto: () => Promise<Blob> = drawSampleReceipt): CameraAdapter {
  const pick = async () => ok({ blob: await makePhoto(), discard: async () => undefined });
  return { take: pick, choose: pick, discardForgotten: nothingToDiscard, onRestored: neverRestored };
}
