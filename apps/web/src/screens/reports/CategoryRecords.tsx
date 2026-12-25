import type { LocalDate } from "@listbud/domain";
import type { LedgerEntry } from "@listbud/ledger";
import { DateText, ListCard, ListRow, Money } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Spending } from "@/lib/reportQueries";
import { useShortDate } from "@/lib/useShortDate";

type Props = {
  label: string;
  entries: readonly LedgerEntry[];
  records: Spending["records"];
  /** For an expense without a shop, and a payment whose bill is gone. */
  categoryName: string;
  today: LocalDate;
};

/** The payments and expenses that the total is made of. A tap opens one. */
export function CategoryRecords({ label, entries, records, categoryName, today }: Props) {
  const { t } = useTranslation("bills");
  const navigate = useNavigate();
  const dateOf = useShortDate(today);
  return (
    <ListCard label={label}>
      {entries.map(({ id, source, date, amount }) => {
        const trailing = <Money size="row" amount={amount} />;
        if (source === "expense") {
          return (
            <ListRow
              key={id}
              title={records.shopOf(id) || categoryName}
              subtitle={<DateText date={date} today={today} />}
              trailing={trailing}
              onPress={() => void navigate({ to: "/expenses/$expenseId", params: { expenseId: id } })}
            />
          );
        }
        const paid = records.billOf(id);
        return (
          <ListRow
            key={id}
            title={paid?.bill.name ?? categoryName}
            subtitle={t("paidOn", { date: dateOf(date) })}
            trailing={trailing}
            {...(paid && {
              onPress: () =>
                void navigate({ to: "/bills/$billId", params: { billId: paid.bill.id }, search: { due: paid.dueOn } }),
            })}
          />
        );
      })}
    </ListCard>
  );
}
