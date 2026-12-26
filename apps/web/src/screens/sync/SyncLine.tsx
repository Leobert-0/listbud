import type { SyncProgress } from "@listbud/data";
import { formatClockTime, todayInManila } from "@listbud/domain";
import { Skeleton } from "@listbud/ui";
import { CircleCheck, CloudOff, CloudUpload, RefreshCw, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSyncState } from "@/lib/syncQueries";
import { useDayName } from "@/lib/useDayName";
import { useOnline } from "@/lib/useOnline";
import { usePreferences } from "@/stores/preferences";

/** One sentence with the current state, and when everything went through the last time. */
export function SyncLine({ progress }: { progress: SyncProgress | undefined }) {
  const { t } = useTranslation("sync");
  const { running, error } = useSyncState();
  const online = useOnline();
  const { language, uploadOnWifiOnly } = usePreferences();
  const dayName = useDayName();
  if (!progress) return <Skeleton shape="row" />;
  const { records, photos, finishedAt } = progress;

  const waiting = [
    records > 0 && t("waiting.records", { count: records }),
    photos > 0 && t("waiting.photos", { count: photos }),
  ].filter((text) => text !== false);
  const [Icon, sentence] = (() => {
    if (running) return [RefreshCw, t("state.running")] as const;
    if (!online || error?.code === "offline") return [CloudOff, t("state.offline")] as const;
    if (error) return [TriangleAlert, t("state.failed")] as const;
    if (waiting.length > 0) return [CloudUpload, waiting.join(", ")] as const;
    return [CircleCheck, t("state.done")] as const;
  })();
  const details = [
    Icon !== CloudUpload && waiting.join(", "),
    photos > 0 && uploadOnWifiOnly && t("waiting.wifi"),
    finishedAt === null ? t("never") : t("last", momentWords(finishedAt)),
  ].filter(Boolean);

  function momentWords(moment: string) {
    const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit" });
    const at = new Date(moment);
    return { day: dayName(todayInManila(at)), time: formatClockTime(clock.format(at), language) };
  }

  return (
    <div className="flex gap-3" role="status">
      <Icon
        aria-hidden
        className={`mt-0.5 size-6 shrink-0 ${running ? "animate-spin motion-reduce:animate-none" : ""} ${error && error.code !== "offline" ? "text-danger" : ""}`}
      />
      <div className="grid gap-1">
        <p className="text-body font-medium">{sentence}</p>
        {details.map((text) => (
          <p key={String(text)} className="text-caption text-mute">
            {text}
          </p>
        ))}
      </div>
    </div>
  );
}
