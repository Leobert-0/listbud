import type { Result } from "@homeledger/domain";
import type { Unsubscribe } from "../subscription";

export type PickedImage = { blob: Blob };

export type CameraAdapter = {
  take(): Promise<Result<PickedImage>>;
  choose(): Promise<Result<PickedImage>>;
  /** Android may close the app while the camera is open. The photo then arrives here after the restart. */
  onRestored(listener: (photo: Result<PickedImage>) => void): Unsubscribe;
};
