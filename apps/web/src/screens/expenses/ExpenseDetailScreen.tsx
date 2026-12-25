import type { Expense } from "@listbud/domain";
import {
  Button,
  Card,
  CategoryTile,
  DateText,
  DetailRow,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  ErrorNote,
  ListCard,
  Money,
  Skeleton,
} from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { EllipsisVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useExpenseDetail, useRemoveExpense } from "@/lib/expenseQueries";
import { useCategoryLookup, useCurrentMember, useMembers } from "@/lib/queries";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { ReceiptPhoto } from "@/screens/receipts/ReceiptPhoto";

/** M-11 */
export function ExpenseDetailScreen({ expenseId }: { expenseId: string }) {
  const { t } = useTranslation(["expenses", "common", "errors"]);
  const navigate = useNavigate();
  const today = useToday();
  const detail = useExpenseDetail(expenseId);
  const members = useMembers();
  const member = useCurrentMember();
  const categoryOf = useCategoryLookup();

  if (detail.isError) {
    return (
      <StackShell title={t("detail.title")}>
        <ErrorNote message={t(detail.error.messageKey)} onRetry={() => void detail.refetch()} />
      </StackShell>
    );
  }
  if (!detail.data || !member) {
    return (
      <StackShell title={t("detail.title")}>
        <div aria-busy>
          <ListCard>
            <Skeleton shape="row" />
            <Skeleton shape="row" />
          </ListCard>
        </div>
      </StackShell>
    );
  }

  const { expense, receipts } = detail.data;
  const category = categoryOf(expense.categoryId);
  const payer = members.data?.find(({ userId }) => userId === expense.paidBy);
  return (
    <StackShell title={t("detail.title")} action={member.role === "viewer" ? null : <ExpenseMenu expense={expense} />}>
      <div className="grid gap-4">
        <p>
          <Money size="stat" amount={expense.amountCentavos} />
        </p>
        <div className="flex items-center gap-3">
          <CategoryTile category={category} />
          <div className="min-w-0">
            <h2 className="wrap-anywhere text-heading-md">{expense.merchant || category.name}</h2>
            <p className="text-body text-mute">
              {expense.merchant ? `${category.name}, ` : null}
              <DateText date={expense.spentOn} today={today} />
            </p>
          </div>
        </div>
      </div>
      {receipts.length > 0 ? (
        <div className="grid gap-4">
          {receipts.map((receipt, index) => (
            <ReceiptPhoto
              key={receipt.id}
              receipt={receipt}
              alt={t("detail.photo", { number: index + 1 })}
              onOpen={() => void navigate({ to: "/receipts/$receiptId", params: { receiptId: receipt.id } })}
            />
          ))}
        </div>
      ) : null}
      <Card>
        <dl className="-my-2 divide-y divide-hairline">
          <DetailRow label={t("detail.method")}>{t(`common:method.${expense.method}`)}</DetailRow>
          {payer ? <DetailRow label={t("detail.by")}>{payer.displayName}</DetailRow> : null}
          {expense.note ? <DetailRow label={t("detail.note")}>{expense.note}</DetailRow> : null}
        </dl>
      </Card>
    </StackShell>
  );
}

function ExpenseMenu({ expense }: { expense: Expense }) {
  const { t } = useTranslation("expenses");
  const navigate = useNavigate();
  const goBack = useGoBack();
  const remove = useRemoveExpense();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="icon" aria-label={t("detail.menu")}>
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onSelect={() => void navigate({ to: "/expenses/$expenseId/edit", params: { expenseId: expense.id } })}
        >
          {t("menu.edit")}
        </DropdownMenuItem>
        <DropdownMenuItem
          tone="danger"
          onSelect={() => {
            // First leave, so that this screen does not say for a moment that the expense is gone.
            goBack();
            void remove(expense);
          }}
        >
          {t("menu.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
