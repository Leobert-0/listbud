import { logError } from "@listbud/domain";
import type { ReceiptItem } from "@listbud/ledger";
import { toast } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useReceiptFiles } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";

/** The Android share sheet, or a download in a browser. The name of the file says no more than the day. */
export function useShareReceipt(): (item: ReceiptItem) => Promise<void> {
  const { t } = useTranslation(["common", "errors"]);
  const files = useReceiptFiles();
  const { share } = useDevice();
  return async ({ receipt: { id, mimeType }, takenOn }) => {
    const found = await files.url(id);
    if (!found.ok) {
      toast.error(t(found.error.messageKey));
      return;
    }
    try {
      const blob = await (await fetch(found.data)).blob();
      const ending = mimeType === "application/pdf" ? "pdf" : blob.type === "image/svg+xml" ? "svg" : "jpg";
      const shared = await share.file(`receipt-${takenOn}.${ending}`, blob);
      if (!shared.ok) toast.error(t(shared.error.messageKey));
    } catch (cause) {
      logError("[web/shareReceipt]", cause);
      toast.error(t("errors:share.failed"));
    } finally {
      if (found.data.startsWith("blob:")) URL.revokeObjectURL(found.data);
    }
  };
}
