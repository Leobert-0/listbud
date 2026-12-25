import { App } from "@capacitor/app";
import { err } from "@homeledger/domain";
import { toUnsubscribe, type Unsubscribe } from "../subscription";
import { cameraError, toPickedImage } from "./capturePhoto";
import type { CameraAdapter } from "./types";

const CONTEXT = "[device/camera.restored]";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** takePhoto returns one photo, chooseFromGallery returns a list. The restored event carries either. */
export function findWebPath(data: unknown): string | undefined {
  if (!isRecord(data)) return undefined;
  const photo: unknown = Array.isArray(data.results) ? data.results[0] : data;
  return isRecord(photo) && typeof photo.webPath === "string" ? photo.webPath : undefined;
}

export function onRestoredPhoto(listener: Parameters<CameraAdapter["onRestored"]>[0]): Unsubscribe {
  return toUnsubscribe(
    App.addListener("appRestoredResult", (event) => {
      if (event.pluginId !== "Camera") return;
      if (!event.success) {
        listener(err({ code: "not-found", messageKey: "errors:camera.noPhoto", cause: event.error, context: CONTEXT }));
        return;
      }
      toPickedImage(findWebPath(event.data), CONTEXT).then(listener, (cause: unknown) =>
        listener(cameraError(cause, CONTEXT)),
      );
    }),
  );
}
