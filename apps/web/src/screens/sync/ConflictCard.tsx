import type { SyncedEntity } from "@listbud/data";
import type { Frequency, SyncConflict, Usage } from "@listbud/domain";
import { Button, Card, DateText, Money } from "@listbud/ui";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryLookup, useMembers } from "@/lib/queries";
import { useSettleConflict } from "@/lib/syncQueries";
import { useToday } from "@/lib/useToday";
import { changedFields, type ValueKind } from "./conflictFields";
import type { RecordNames } from "./useRecordNames";

type Props = { conflict: SyncConflict; names: RecordNames };

/** Both versions of one record next to each other, with only what is different. */
export function ConflictCard({ conflict, names }: Props) {
  const { t } = useTranslation(["sync", "bills", "expenses", "budgets", "settings"]);
  const settle = useSettleConflict();
  const headingId = useId();
  const { id, mine, theirs } = conflict;
  const entity = conflict.entity as SyncedEntity;
  const fields = changedFields(entity, theirs, mine);
  const choose = (choice: "keepTheirs" | "useMine") => settle.mutate({ id, choice });
  return (
    <Card as="article" className="grid gap-4">
      <header>
        <h3 id={headingId} className="wrap-anywhere text-body font-medium">
          {names.nameOf(entity, theirs)}
        </h3>
        <p className="text-caption text-mute">{names.kindOf(entity, theirs)}</p>
      </header>
      {fields.length === 0 ? <p className="text-body text-ink-muted">{t("conflict.small")}</p> : null}
      <table aria-labelledby={headingId} className="w-full table-fixed border-collapse text-left text-body">
        <thead>
          <tr className="text-mute">
            <th scope="col" className="pr-2 pb-2 text-caption">
              {t("conflict.theirs")}
            </th>
            <th scope="col" className="pb-2 pl-2 text-caption">
              {t("conflict.mine")}
            </th>
          </tr>
        </thead>
        {fields.map(({ path, label, kind, ...sides }) => (
          <tbody key={path} className="border-t border-hairline">
            <tr>
              <th scope="rowgroup" colSpan={2} className="pt-3 text-caption text-mute">
                {t(label)}
              </th>
            </tr>
            <tr className="align-top">
              <td className="wrap-anywhere pr-2 pb-3">
                <Value kind={kind} value={sides.theirs} names={names} />
              </td>
              <td className="wrap-anywhere pb-3 pl-2">
                <Value kind={kind} value={sides.mine} names={names} />
              </td>
            </tr>
          </tbody>
        ))}
      </table>
      <div className="grid grid-cols-2 gap-4">
        <Button variant="slate" size="sm" disabled={settle.isPending} onClick={() => choose("keepTheirs")}>
          {t("conflict.keep")}
        </Button>
        <Button variant="slate" size="sm" disabled={settle.isPending} onClick={() => choose("useMine")}>
          {t("conflict.use")}
        </Button>
      </div>
    </Card>
  );
}

function Value({ kind, value, names }: { kind: ValueKind; value: unknown; names: RecordNames }) {
  const { t } = useTranslation(["sync", "bills", "common", "receipts"]);
  const categoryOf = useCategoryLookup();
  const members = useMembers();
  const today = useToday();
  if (kind === "deleted") return t(value ? "value.deleted" : "value.kept");
  if (kind === "hidden") return t(value ? "value.hidden" : "value.shown");
  if (kind === "link") return names.linkedName(value) ?? t("receipts:filter.unlinked");
  if (value === null || value === "") return t("value.empty");
  switch (kind) {
    case "money":
      return <Money amount={value as number} />;
    case "date":
      return <DateText date={String(value)} today={today} style="short" />;
    case "category":
      return categoryOf(String(value)).name;
    case "method":
      return t(`common:method.${value as "cash"}`);
    case "person":
      return members.data?.find(({ userId }) => userId === value)?.displayName ?? t("value.empty");
    case "repeat":
      return t(`bills:repeat.${value as Frequency}`);
    case "reminders": {
      const days = value as readonly number[];
      const words = days.map((count) =>
        count === 0 ? t("bills:reminder.onTheDay") : t("bills:reminder.before", { count }),
      );
      return words.length > 0 ? words.join(", ") : t("value.empty");
    }
    case "usage": {
      const { quantity, unit } = value as Usage;
      return `${quantity} ${unit}`;
    }
    case "text":
      return String(value);
  }
}
