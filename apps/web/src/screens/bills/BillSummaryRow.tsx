import type { LocalDate } from "@listbud/domain";
import type { BillSummary } from "@listbud/ledger";
import { BillRow } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import type { CategoryLookup } from "@/lib/queries";

type Props = { summary: BillSummary; categoryOf: CategoryLookup; today: LocalDate };

/** A bill in any list. It opens the bill at this due date. */
export function BillSummaryRow({ summary, categoryOf, today }: Props) {
  const navigate = useNavigate();
  const { bill, period, paidCentavos, paidOn, status } = summary;
  return (
    <BillRow
      name={bill.name}
      category={categoryOf(bill.categoryId)}
      dueOn={period.dueOn}
      today={today}
      amount={period.amountCentavos}
      paid={paidCentavos}
      paidOn={paidOn}
      status={status}
      onPress={() =>
        void navigate({ to: "/bills/$billId", params: { billId: bill.id }, search: { due: period.dueOn } })
      }
    />
  );
}
