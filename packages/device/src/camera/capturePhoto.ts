import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { err, logError, ok, type Result } from "@listbud/domain";
import { discardCopy } from "./discardCopy";
import type { PickedImage } from "./types";

export async function takeReceiptPhoto(): Promise<Result<PickedImage>> {
  try {
    // getPhoto is deprecated, but takePhoto loses the photo when Android closes the app behind the camera.
    // See library-docs.md, Camera.
    const photo = await Camera.getPhoto({
      source: CameraSource.Camera,
      resultType: CameraResultType.Uri,
      quality: 90,
      saveToGallery: false,
      webUseInput: true, // PWA Elements is not installed, so a browser goes straight to its file input
    });
    return await toPickedImage(photo.webPath, "[device/camera.take]");
  } catch (cause) {
    return cameraError(cause, "[device/camera.take]");
  }
}

export async function chooseReceiptPhoto(): Promise<Result<PickedImage>> {
  try {
    const { results } = await Camera.chooseFromGallery({ quality: 90 });
    return await toPickedImage(results[0]?.webPath, "[device/camera.choose]");
  } catch (cause) {
    return cameraError(cause, "[device/camera.choose]");
  }
}

/** webPath works in both the browser and the Android WebView, so one code path covers both. */
export async function toPickedImage(webPath: string | undefined, context: string): Promise<Result<PickedImage>> {
  if (!webPath) return err({ code: "not-found", messageKey: "errors:camera.noPhoto", context });
  const response = await fetch(webPath);
  if (!response.ok) return err({ code: "not-found", messageKey: "errors:camera.noPhoto", context });
  return ok({ blob: await response.blob(), discard: () => discardCopy(webPath) });
}

/** The code comes from the photo picker. */
const CANCELLED_CODE = "OS-PLUG-CAMR-0020";
/** getPhoto and the browser send no code, only this text. See library-docs.md, Camera. */
const CANCELLED_MESSAGE = "User cancelled photos app";

/** Android only, when the person said no. */
const DENIED_MESSAGE = "User denied access to camera";

/** Closing the camera or the picker is not a failure, so the screen shows nothing for "cancelled". */
export function cameraError(cause: unknown, context: string): Result<PickedImage> {
  const code = cause instanceof Error && "code" in cause ? String(cause.code) : "";
  const message = cause instanceof Error ? cause.message : "";
  if (code === CANCELLED_CODE || message === CANCELLED_MESSAGE) {
    return err({ code: "cancelled", messageKey: "errors:camera.cancelled", cause, context });
  }
  if (message === DENIED_MESSAGE) {
    return err({ code: "permission-denied", messageKey: "errors:camera.denied", cause, context });
  }
  logError(context, cause);
  return err({ code: "device-unavailable", messageKey: "errors:camera.unavailable", cause, context });
}
