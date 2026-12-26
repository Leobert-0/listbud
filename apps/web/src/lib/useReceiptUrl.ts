import type { AppError, Receipt, Result } from "@listbud/domain";
import { ok } from "@listbud/domain";
import type { PhotoSize } from "@listbud/sync";
import { useCallback, useEffect, useState } from "react";
import { useReceiptFiles } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";
import { fileIdOf } from "./photoStore";
import { useOnline } from "./useOnline";

/** Opens a photo from the device. One that another phone took is fetched once and kept. */
export function useOpenReceipt(): (receipt: Receipt, size: PhotoSize) => Promise<Result<string>> {
  const files = useReceiptFiles();
  const { fetchPhoto } = useCloud();
  const isSignedIn = useSession(({ account }) => account !== null);
  return useCallback(
    async (receipt, size) => {
      const fileId = fileIdOf(receipt.id, size);
      const found = await files.url(fileId);
      const isElsewhere = !found.ok && found.error.code === "not-found" && receipt.uploadStatus === "uploaded";
      // A PDF has no small photo.
      if (!isElsewhere || !isSignedIn || (size === "small" && receipt.mimeType === "application/pdf")) return found;
      const fetched = await fetchPhoto(receipt, size);
      if (!fetched.ok) return fetched;
      // When the phone is full, it shows all the same.
      await files.put(fileId, fetched.data);
      return ok(URL.createObjectURL(fetched.data));
    },
    [files, fetchPhoto, isSignedIn],
  );
}

export type ReceiptUrl = {
  /** Undefined while loading, null when there is nothing to show. */
  url: string | null | undefined;
  /** Why there is nothing to show. */
  problem: AppError["messageKey"] | null;
};
const LOADING: ReceiptUrl = { url: undefined, problem: null };

/** Without a receipt it stays at loading. */
export function useReceiptUrl(receipt: Receipt | undefined, size: PhotoSize): ReceiptUrl {
  const open = useOpenReceipt();
  const online = useOnline();
  const [found, setFound] = useState<ReceiptUrl & { fileId: string }>();
  const fileId = receipt && fileIdOf(receipt.id, size);
  /** Reading the records again gives a new object for the same receipt. The photo stays. */
  const [shown, setShown] = useState(receipt);
  if (shown?.id !== receipt?.id || shown?.uploadStatus !== receipt?.uploadStatus) setShown(receipt);
  const tryAgain = online && found?.problem === "errors:files.needsConnection";

  // biome-ignore lint/correctness/useExhaustiveDependencies: `tryAgain` starts it again when the connection is back
  useEffect(() => {
    if (!shown || !fileId) return;
    let isShown = true;
    let opened: string | null = null;
    const forget = () => {
      if (opened?.startsWith("blob:")) URL.revokeObjectURL(opened);
    };
    void open(shown, size).then((result) => {
      opened = result.ok ? result.data : null;
      if (isShown) setFound({ fileId, url: opened, problem: result.ok ? null : result.error.messageKey });
      else forget();
    });
    return () => {
      isShown = false;
      forget();
    };
  }, [fileId, open, shown, size, tryAgain]);

  return fileId !== undefined && found?.fileId === fileId ? found : LOADING;
}
