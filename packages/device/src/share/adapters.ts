import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { err, logError, ok, type Result } from "@listbud/domain";
import { isStorageFull } from "../files/fileErrors";
import { toBase64 } from "../files/toBase64";

/** What leaves the app, because the person asked for it. */
export type ShareAdapter = {
  /** Closing the share sheet without choosing an app is not an error. */
  file(name: string, blob: Blob): Promise<Result<void>>;
  /** False in a browser without a share sheet. Then copying is the only way. */
  canShareText: boolean;
  text(text: string): Promise<Result<void>>;
  copy(text: string): Promise<Result<void>>;
};

/** In the cache, which other apps may read through the FileProvider. Nothing else of the app is there. */
const FOLDER = "shared";

function shareError(cause: unknown): Result<never> {
  logError("[device/share]", cause);
  if (isStorageFull(cause)) {
    return err({ code: "storage-full", messageKey: "errors:files.storageFull", cause, context: "[device/share]" });
  }
  return err({ code: "unknown", messageKey: "errors:share.failed", cause, context: "[device/share]" });
}

const isCancelled = (cause: unknown) =>
  cause instanceof Error && (cause.name === "AbortError" || /cancell?ed/i.test(cause.message));

async function shareText(share: () => Promise<unknown>): Promise<Result<void>> {
  try {
    await share();
    return ok(undefined);
  } catch (cause) {
    return isCancelled(cause) ? ok(undefined) : shareError(cause);
  }
}

/** The Android WebView has the same call as a browser. */
async function copy(text: string): Promise<Result<void>> {
  try {
    await navigator.clipboard.writeText(text);
    return ok(undefined);
  } catch (cause) {
    logError("[device/share.copy]", cause);
    return err({ code: "unknown", messageKey: "errors:share.notCopied", cause, context: "[device/share.copy]" });
  }
}

/** The copy of last time. The other app may still have been reading it then, so it could not be deleted sooner. */
async function clearFolder(): Promise<void> {
  try {
    await Filesystem.rmdir({ path: FOLDER, directory: Directory.Cache, recursive: true });
  } catch {
    // The first time there is no folder.
  }
}

export const nativeShare: ShareAdapter = {
  async file(name, blob) {
    try {
      await clearFolder();
      const { uri } = await Filesystem.writeFile({
        path: `${FOLDER}/${name}`,
        directory: Directory.Cache,
        data: await toBase64(blob),
        recursive: true,
      });
      await Share.share({ files: [uri] });
      return ok(undefined);
    } catch (cause) {
      return isCancelled(cause) ? ok(undefined) : shareError(cause);
    }
  },
  canShareText: true,
  text: (text) => shareText(() => Share.share({ text })),
  copy,
};

/** Long enough for the browser to have read the file. */
const DOWNLOAD_MS = 60_000;

/** A browser downloads the file. */
export const webShare: ShareAdapter = {
  async file(name, blob) {
    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_MS);
      return ok(undefined);
    } catch (cause) {
      return shareError(cause);
    }
  },
  canShareText: typeof navigator !== "undefined" && "share" in navigator,
  text: (text) => shareText(() => navigator.share({ text })),
  copy,
};

export type MockShare = ShareAdapter & {
  /** The names of the files that were shared, oldest first. */
  shared(): readonly { name: string; blob: Blob }[];
  /** The words that were shared or copied, oldest first. */
  texts(): readonly string[];
};

export function createMockShare(): MockShare {
  const files: { name: string; blob: Blob }[] = [];
  const texts: string[] = [];
  const keep = async (text: string) => {
    texts.push(text);
    return ok(undefined);
  };
  return {
    async file(name, blob) {
      files.push({ name, blob });
      return ok(undefined);
    },
    canShareText: true,
    text: keep,
    copy: keep,
    shared: () => files,
    texts: () => texts,
  };
}
