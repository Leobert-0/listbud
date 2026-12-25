import type { LocalDate } from "@listbud/domain";
import type { BillSummary } from "@listbud/ledger";
import { DateText, ListCard, ListRow, Money, SectionHeading, StatusBadge } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/** Opening the last one of these shows the six before it. */
const SHOWN = 6;

type Props = { summaries: readonly BillSummary[]; before: LocalDate; today: LocalDate };

export function EarlierBills({ summaries, before, today }: Props) {
  const { t } = useTranslation("bills");
  const navigate = useNavigate();
  const earlier = summaries
    .filter(({ period }) => period.dueOn < before)
    .sort((a, b) => b.period.dueOn.localeCompare(a.period.dueOn))
    .slice(0, SHOWN);
  if (earlier.length === 0) return null;
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("detail.earlier")} />
      <ListCard label={t("detail.earlier")}>
        {earlier.map(({ bill, period, status }) => (
          <ListRow
            key={period.id}
            title={<DateText date={period.dueOn} today={today} style="long" />}
            subtitle={period.usage ? `${period.usage.quantity} ${period.usage.unit}` : null}
            trailing={
              <>
                {period.amountCentavos === null ? (
                  <span className="text-caption text-mute">{t("amount.notSet")}</span>
                ) : (
                  <Money size="row" amount={period.amountCentavos} />
                )}
                <StatusBadge status={status} />
              </>
            }
            onPress={() =>
              void navigate({ to: "/bills/$billId", params: { billId: bill.id }, search: { due: period.dueOn } })
            }
          />
        ))}
      </ListCard>
    </section>
  );
}
