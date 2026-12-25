import { Camera } from "@capacitor/camera";
import { err, ok, type Result } from "@homeledger/domain";
import type { PickedImage } from "./types";

export async function takeReceiptPhoto(): Promise<Result<PickedImage>> {
  try {
    // webUseInput: PWA Elements is not installed, so a browser goes straight to its file input.
    const photo = await Camera.takePhoto({ quality: 90, saveToGallery: false, webUseInput: true });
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
  return ok({ blob: await response.blob() });
}

const CANCELLED_CODES = new Set(["OS-PLUG-CAMR-0006", "OS-PLUG-CAMR-0020"]);
/** The browser version of the plugin sends no code, only this text. See library-docs.md, Camera. */
const CANCELLED_IN_BROWSER = "User cancelled photos app";

/** Closing the camera or the picker is not a failure, so the screen shows nothing for "cancelled". */
export function cameraError(cause: unknown, context: string): Result<PickedImage> {
  const code = cause instanceof Error && "code" in cause ? String(cause.code) : "";
  const message = cause instanceof Error ? cause.message : "";
  if (CANCELLED_CODES.has(code) || message === CANCELLED_IN_BROWSER) {
    return err({ code: "cancelled", messageKey: "errors:camera.cancelled", cause, context });
  }
  return err({ code: "device-unavailable", messageKey: "errors:camera.unavailable", cause, context });
}
