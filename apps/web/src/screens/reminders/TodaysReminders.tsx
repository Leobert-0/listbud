import type { LocalDate } from "@listbud/domain";
import type { BillSummary } from "@listbud/ledger";
import { ListCard, SectionHeading } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import type { CategoryLookup } from "@/lib/queries";
import { useNotificationPermission } from "@/lib/reminderQueries";
import { BillSummaryRow } from "@/screens/bills/BillSummaryRow";

type Props = { reminders: readonly BillSummary[]; categoryOf: CategoryLookup; today: LocalDate };

/** On Home, in place of the notifications that a browser cannot show or a phone may not. */
export function TodaysReminders({ reminders, categoryOf, today }: Props) {
  const { t } = useTranslation("reminders");
  const permission = useNotificationPermission().data;
  if (reminders.length === 0 || !permission || permission === "granted") return null;
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("today")} />
      <ListCard label={t("today")}>
        {reminders.map((summary) => (
          <BillSummaryRow key={summary.period.id} summary={summary} categoryOf={categoryOf} today={today} />
        ))}
      </ListCard>
    </section>
  );
}
