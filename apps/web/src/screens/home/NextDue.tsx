import type { LocalDate } from "@listbud/domain";
import type { NextDue as NextDueBill } from "@listbud/ledger";
import { NextDueCard } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";

type Props = { next: NextDueBill; hasBills: boolean; today: LocalDate; canEdit: boolean };

/** Fills the navy card. A viewer gets no button. */
export function NextDue({ next, hasBills, today, canEdit }: Props) {
  const navigate = useNavigate();
  if (next.kind === "later") return <NextDueCard kind="later" dueOn={next.dueOn} />;
  if (next.kind === "none") {
    return (
      <NextDueCard
        kind="none"
        hasBills={hasBills}
        {...(canEdit && { onAdd: () => void navigate({ to: "/bills/new" }) })}
      />
    );
  }
  const { bill, period, paidCentavos, status } = next.summary;
  return (
    <NextDueCard
      kind="bill"
      name={bill.name}
      dueOn={period.dueOn}
      today={today}
      amount={period.amountCentavos}
      paid={paidCentavos}
      status={status}
      moreOverdue={next.moreOverdue}
      {...(canEdit && {
        onPay: () =>
          void navigate({ to: "/bills/$billId/pay", params: { billId: bill.id }, search: { due: period.dueOn } }),
      })}
    />
  );
}
