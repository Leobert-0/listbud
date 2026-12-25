import type { Bill, LocalDate } from "@listbud/domain";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { EllipsisVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBillActions } from "@/lib/billQueries";
import { useGoBack } from "@/lib/useGoBack";
import { useShortDate } from "@/lib/useShortDate";

type Props = {
  bill: Bill;
  shownDueOn: LocalDate | undefined;
  today: LocalDate;
  /** Left out while there is no amount to change. */
  onChangeAmount?: () => void;
};

export function BillMenu({ bill, shownDueOn, today, onChangeAmount }: Props) {
  const { t } = useTranslation("bills");
  const navigate = useNavigate();
  const goBack = useGoBack();
  const dateOf = useShortDate(today);
  const { end, restart, remove } = useBillActions(today);
  // The bill on the screen still has to be paid, so it is the last one, not one that disappears.
  const lastDueOn = shownDueOn && shownDueOn > today ? shownDueOn : today;
  const removeBill = () => {
    // First leave, so that this screen does not say for a moment that the bill is gone.
    goBack();
    void remove(bill);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="icon" aria-label={t("detail.menu")}>
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => void navigate({ to: "/bills/$billId/edit", params: { billId: bill.id } })}>
          {t("menu.edit")}
        </DropdownMenuItem>
        {onChangeAmount ? (
          <DropdownMenuItem onSelect={onChangeAmount}>{t("enterAmount.change")}</DropdownMenuItem>
        ) : null}
        {bill.recurrence.lastDueOn === null ? (
          <DropdownMenuItem onSelect={() => void end(bill, lastDueOn, dateOf(lastDueOn))}>
            {t("menu.end")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => void restart(bill)}>{t("menu.restart")}</DropdownMenuItem>
        )}
        <DropdownMenuItem tone="danger" onSelect={removeBill}>
          {t("menu.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
