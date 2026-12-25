import { Directory, Filesystem } from "@capacitor/filesystem";
import { logError } from "@listbud/domain";

/**
 * The only two places where the plugin leaves photos. Both belong to this app alone. Files are named inside them and
 * never by their full path, so a photo in the person's gallery can never be deleted by this.
 */
const PLACES = [
  // The picker, and a photo that the plugin had to turn or shrink.
  { directory: Directory.Cache, pattern: /\/cache\/(.+)$/ },
  // The camera. Android never empties this folder by itself.
  { directory: Directory.External, pattern: /\/Android\/data\/[^/]+\/files\/(Pictures\/.+)$/ },
];
const CAMERA_FOLDER = "Pictures";

export function findOwnCopy(webPath: string): { path: string; directory: Directory } | null {
  const fullPath = decodeURIComponent(webPath.split(/[?#]/)[0] ?? "");
  if (fullPath.split("/").includes("..")) return null;
  for (const { directory, pattern } of PLACES) {
    const path = pattern.exec(fullPath)?.[1];
    if (path) return { path, directory };
  }
  return null;
}

/** A failure is only noted, because the receipt is saved already. discardForgotten() tries again later. */
export async function discardCopy(webPath: string): Promise<void> {
  if (webPath.startsWith("blob:")) return URL.revokeObjectURL(webPath);
  const copy = findOwnCopy(webPath);
  if (!copy) return;
  try {
    await Filesystem.deleteFile(copy);
  } catch (cause) {
    logError("[device/camera.discard]", cause);
  }
}

/** Photos of the camera that nobody saved, because the app was closed before that. */
export async function discardForgotten(before: Date): Promise<void> {
  try {
    const { files } = await Filesystem.readdir({ path: CAMERA_FOLDER, directory: Directory.External });
    for (const { name, type, mtime } of files) {
      if (type !== "file" || mtime >= before.getTime()) continue;
      await Filesystem.deleteFile({ path: `${CAMERA_FOLDER}/${name}`, directory: Directory.External });
    }
  } catch (cause) {
    // Before the first photo there is no such folder.
    if (!isMissing(cause)) logError("[device/camera.discardForgotten]", cause);
  }
}

const isMissing = (cause: unknown) => cause instanceof Error && "code" in cause && cause.code === "OS-PLUG-FILE-0008";
