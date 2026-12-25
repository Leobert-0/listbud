import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { ok } from "@listbud/domain";
import { fileError, fileMissing } from "./fileErrors";
import type { FileStore } from "./types";

const MISSING_FILE = "OS-PLUG-FILE-0008";
/** The WebView goes by the ending when it opens a file, so a PDF needs its own. */
const ENDINGS = ["jpg", "pdf"] as const;
const pathFor = (id: string, ending: (typeof ENDINGS)[number]) => `receipts/${id}.${ending}`;
const isMissing = (cause: unknown) => cause instanceof Error && "code" in cause && cause.code === MISSING_FILE;

export const nativeFileStore: FileStore = {
  async put(id, blob) {
    try {
      await Filesystem.writeFile({
        path: pathFor(id, blob.type === "application/pdf" ? "pdf" : "jpg"),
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
    for (const ending of ENDINGS) {
      try {
        const { uri } = await Filesystem.stat({ path: pathFor(id, ending), directory: Directory.Data });
        return ok(Capacitor.convertFileSrc(uri));
      } catch (cause) {
        if (!isMissing(cause)) return fileError(cause, "[device/files.url]");
      }
    }
    return fileMissing("[device/files.url]");
  },
  async delete(id) {
    for (const ending of ENDINGS) {
      try {
        await Filesystem.deleteFile({ path: pathFor(id, ending), directory: Directory.Data });
      } catch (cause) {
        if (!isMissing(cause)) return fileError(cause, "[device/files.delete]");
      }
    }
    return ok(undefined);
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
