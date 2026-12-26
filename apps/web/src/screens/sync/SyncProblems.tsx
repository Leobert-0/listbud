import type { SyncProgress } from "@listbud/data";
import type { ErrorKey } from "@listbud/i18n";
import { Button, ListCard, ListRow, SectionHeading } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useCloud } from "@/providers/SyncProvider";
import type { RecordNames } from "./useRecordNames";

type Props = { problems: SyncProgress["problems"]; names: RecordNames };

/** What the server refused, and why. The records are still on this device. */
export function SyncProblems({ problems, names }: Props) {
  const { t } = useTranslation(["sync", "common", "errors"]);
  const { progress } = useCloud();
  return (
    <section className="grid justify-items-start gap-3">
      <SectionHeading title={t("problem.title")} />
      <div className="w-full">
        <ListCard label={t("problem.title")}>
          {problems.map(({ entry, entity, record }) => (
            <ListRow
              key={entry.id}
              title={names.nameOf(entity, record)}
              subtitle={t((entry.lastError ?? "errors:network.failed") as ErrorKey)}
            />
          ))}
        </ListCard>
      </div>
      <Button variant="slate" onClick={() => void progress.tryAgain()}>
        {t("common:action.retry")}
      </Button>
    </section>
  );
}
