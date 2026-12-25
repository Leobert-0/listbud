import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { ok } from "@homeledger/domain";
import { fileError, fileMissing } from "./fileErrors";
import type { FileStore } from "./types";

const MISSING_FILE = "OS-PLUG-FILE-0008";
const pathFor = (id: string) => `receipts/${id}.jpg`;
const isMissing = (cause: unknown) => cause instanceof Error && "code" in cause && cause.code === MISSING_FILE;

export const nativeFileStore: FileStore = {
  async put(id, blob) {
    try {
      await Filesystem.writeFile({
        path: pathFor(id),
        directory: Directory.Data, // private to the app, removed on uninstall
        data: await toBase64(blob),
        recursive: true,
      });
      return ok(undefined);
    } catch (cause) {
      return fileError(cause, "[device/files.put]");
    }
  },
  async url(id) {
    try {
      const { uri } = await Filesystem.stat({ path: pathFor(id), directory: Directory.Data });
      return ok(Capacitor.convertFileSrc(uri));
    } catch (cause) {
      return isMissing(cause) ? fileMissing("[device/files.url]") : fileError(cause, "[device/files.url]");
    }
  },
  async delete(id) {
    try {
      await Filesystem.deleteFile({ path: pathFor(id), directory: Directory.Data });
      return ok(undefined);
    } catch (cause) {
      return isMissing(cause) ? ok(undefined) : fileError(cause, "[device/files.delete]");
    }
  },
};

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}
