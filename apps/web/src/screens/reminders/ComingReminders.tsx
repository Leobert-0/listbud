import { formatClockTime, type LocalDate, type ReminderInput, todayInManila } from "@listbud/domain";
import { type BillSummary, balance } from "@listbud/ledger";
import { Button, CategoryTile, EmptyState, GroupedList, ListGroup, ListRow, Money, SectionHeading } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CategoryLookup } from "@/lib/queries";
import { useShortDate } from "@/lib/useShortDate";
import { usePreferences } from "@/stores/preferences";
import { useDayTitle } from "./useDayTitle";

/** Enough to see what is next. The settings below must not be a long way down. */
const DAYS_SHOWN = 4;

type Plan = { unpaid: readonly BillSummary[]; coming: readonly ReminderInput[]; hasBills: boolean };
type Props = { plan: Plan; canEdit: boolean; categoryOf: CategoryLookup; today: LocalDate };

export function ComingReminders({ plan, canEdit, categoryOf, today }: Props) {
  const { t } = useTranslation("reminders");
  const language = usePreferences((state) => state.language);
  const time = usePreferences((state) => state.reminderTime);
  const titleOf = useDayTitle(today);
  const [all, setAll] = useState(false);
  const days = byDay(plan);

  if (days.length === 0) {
    return (
      <EmptyState
        message={plan.hasBills ? t("noneComing") : t("empty.none")}
        action={
          canEdit && !plan.hasBills ? (
            <Button variant="slate" asChild>
              <Link to="/bills/new">{t("empty.action")}</Link>
            </Button>
          ) : null
        }
      />
    );
  }
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("coming")} />
      <GroupedList>
        {(all ? days : days.slice(0, DAYS_SHOWN)).map(({ day, bills }) => (
          <ListGroup
            key={day}
            title={<time dateTime={day}>{titleOf(day)}</time>}
            total={<span className="text-caption text-mute tabular">{formatClockTime(time, language)}</span>}
          >
            {bills.map((summary) => (
              <ReminderRow key={summary.period.id} summary={summary} categoryOf={categoryOf} today={today} />
            ))}
          </ListGroup>
        ))}
      </GroupedList>
      {!all && days.length > DAYS_SHOWN ? (
        <Button variant="link" className="justify-self-start" onClick={() => setAll(true)}>
          {t("showAll")}
        </Button>
      ) : null}
    </section>
  );
}

type RowProps = { summary: BillSummary; categoryOf: CategoryLookup; today: LocalDate };

function ReminderRow({ summary, categoryOf, today }: RowProps) {
  const { t } = useTranslation("bills");
  const navigate = useNavigate();
  const dateOf = useShortDate(today);
  const { bill, period, paidCentavos } = summary;
  const left = balance(period.amountCentavos, paidCentavos);
  return (
    <ListRow
      leading={<CategoryTile category={categoryOf(bill.categoryId)} />}
      title={bill.name}
      subtitle={t("due.on", { date: dateOf(period.dueOn) })}
      trailing={
        left === null ? (
          <span className="text-caption text-mute">{t("amount.notSet")}</span>
        ) : (
          <Money size="row" amount={left} />
        )
      }
      onPress={() =>
        void navigate({ to: "/bills/$billId", params: { billId: bill.id }, search: { due: period.dueOn } })
      }
    />
  );
}

/** They come soonest first, and stay so. */
function byDay({ unpaid, coming }: Plan): { day: LocalDate; bills: BillSummary[] }[] {
  const summaryOf = new Map(unpaid.map((summary) => [summary.period.id, summary]));
  const days = new Map<LocalDate, BillSummary[]>();
  for (const { billPeriodId, fireAt } of coming) {
    const summary = summaryOf.get(billPeriodId);
    if (!summary) continue;
    const day = todayInManila(new Date(fireAt));
    days.set(day, [...(days.get(day) ?? []), summary]);
  }
  return [...days].map(([day, bills]) => ({ day, bills }));
}
