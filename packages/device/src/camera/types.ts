import type { Result } from "@listbud/domain";
import type { Unsubscribe } from "../subscription";

export type PickedImage = {
  blob: Blob;
  /** Deletes the copy that the camera or the picker left in the app. It still holds where the photo was taken. */
  discard(): Promise<void>;
};

export type CameraAdapter = {
  take(): Promise<Result<PickedImage>>;
  choose(): Promise<Result<PickedImage>>;
  /** Deletes photos from before this moment that were taken and never saved. */
  discardForgotten(before: Date): Promise<void>;
  /** Android may close the app while the camera is open. The photo then arrives here after the restart. */
  onRestored(listener: (photo: Result<PickedImage>) => void): Unsubscribe;
};
