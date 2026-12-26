import { useTranslation } from "react-i18next";
import { useConflicts, useSyncProgress } from "./syncQueries";

/** What needs attention, or what waits. Nothing when all is well. */
export function useSyncWords(): string {
  const { t } = useTranslation("sync");
  const conflicts = useConflicts().data?.length ?? 0;
  const progress = useSyncProgress();
  if (conflicts > 0) return t("short.compare", { count: conflicts });
  if (!progress) return "";
  if (progress.problems.length > 0) return t("short.problem");
  const count = progress.records + progress.photos;
  return count > 0 ? t("short.waiting", { count }) : "";
}
