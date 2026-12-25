import { type AppError, type Backup, err, logError, parseBackup, type Result } from "@listbud/domain";
import { toast } from "@listbud/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useReceiptFiles, useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";

/** Ten years of a busy household is about 10 MB. Anything far above it is another kind of file. */
const LARGEST_BYTES = 50_000_000;

async function read(file: File): Promise<Result<Backup>> {
  const context = "[web/readBackup]";
  if (file.size > LARGEST_BYTES) return err({ code: "invalid-data", messageKey: "errors:backup.invalid", context });
  try {
    return parseBackup(await file.text());
  } catch (cause) {
    logError(context, cause);
    return err({ code: "unknown", messageKey: "errors:backup.invalid", cause, context });
  }
}

/** First choose() a file, then ask the person, then restore() it. */
export function useRestore() {
  const { t } = useTranslation(["settings", "errors"]);
  const { backups } = useRepositories();
  const files = useReceiptFiles();
  const { documents } = useDevice();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const say = (error: AppError) => {
    toast.error(t(error.messageKey));
    return null;
  };

  /** The photos are not in a backup, but they can still be on this phone. A receipt without its photo shows nothing. */
  const withPhotos = async (backup: Backup): Promise<Backup> => {
    const receipts: Backup["records"]["receipts"] = [];
    for (const receipt of backup.records.receipts) {
      const photo = await files.url(receipt.id);
      if (!photo.ok) continue;
      if (photo.data.startsWith("blob:")) URL.revokeObjectURL(photo.data);
      receipts.push(receipt);
    }
    return { ...backup, records: { ...backup.records, receipts } };
  };

  return {
    /** Null when nothing was chosen, or when it cannot be restored. Then the person knows why. */
    async choose(): Promise<Backup | null> {
      const allowed = await backups.canRestore();
      if (!allowed.ok) return say(allowed.error);
      if (!allowed.data) {
        toast.error(t("errors:backup.notEmpty"));
        return null;
      }
      const file = await documents.open(".json,application/json");
      if (!file) return null;
      const backup = await read(file);
      return backup.ok ? backup.data : say(backup.error);
    },
    async restore(backup: Backup): Promise<void> {
      const restored = await backups.restore(await withPhotos(backup));
      if (!restored.ok) {
        say(restored.error);
        return;
      }
      // Everything in the cache belongs to the empty household.
      queryClient.clear();
      await navigate({ to: "/", replace: true });
      toast(t("export.restored"));
    },
  };
}
