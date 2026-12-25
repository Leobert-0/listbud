import type { Category } from "@listbud/data";
import type { Month } from "@listbud/domain";
import { budgetsOf, budgetUse, monthOf, reportMonths } from "@listbud/ledger";
import { Button, Drawer, EmptyState, ErrorNote, MonthPicker, OptionList } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useBudgetActions } from "@/lib/budgetQueries";
import { useCategories, useCurrentMember } from "@/lib/queries";
import { type Spending, useSpending } from "@/lib/reportQueries";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useToday } from "@/lib/useToday";
import type { ReportsSearch } from "@/screens/reports/reportSearch";
import { BudgetList } from "./BudgetList";
import { BudgetSheet } from "./BudgetSheet";
import { BudgetsSkeleton } from "./BudgetsSkeleton";
import { useBudgetName } from "./useBudgetName";

/** M-18 */
export function BudgetsScreen({ search }: { search: ReportsSearch }) {
  const { t } = useTranslation(["budgets", "errors"]);
  const spending = useSpending(useToday());
  const member = useCurrentMember();
  const categories = useCategories();
  const content = () => {
    const failed = [spending, categories].find(({ isError }) => isError);
    if (failed?.error) return <ErrorNote message={t(failed.error.messageKey)} onRetry={() => void failed.refetch()} />;
    if (!spending.data || !categories.data || !member) return <BudgetsSkeleton />;
    return (
      <Budgets
        search={search}
        spending={spending.data}
        categories={categories.data}
        isOwner={member.role === "owner"}
      />
    );
  };
  return <StackShell title={t("title")}>{content()}</StackShell>;
}

/** The option for a budget over everything. No category has this ID. */
const ALL = "all";

type Props = { search: ReportsSearch; spending: Spending; categories: Category[]; isOwner: boolean };

function Budgets({ search, spending, categories, isOwner }: Props) {
  const { t } = useTranslation("budgets");
  const today = useToday();
  const titleOf = useMonthTitle(today);
  const nameOf = useBudgetName();
  const navigate = useNavigate({ from: "/budgets" });
  const { entries, budgets, categoryIds } = spending;
  const { save, remove } = useBudgetActions(budgets);
  /** Null is the budget over everything, so what is open is kept apart. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<"choose" | "amount" | null>(null);

  const currentMonth = monthOf(today);
  const months = reportMonths(entries, today);
  const month = search.month && months.includes(search.month) ? search.month : currentMonth;
  const uses = budgetUse(budgets, entries, { month, categoryIds });
  const ofMonth = new Map(budgetsOf(budgets, month).map((budget) => [budget.categoryId, budget]));
  const options = [null, ...categories.filter(({ hidden }) => !hidden).map(({ id }) => id)]
    .filter((id) => !ofMonth.has(id))
    .map((id) => ({ value: id ?? ALL, label: nameOf(id) }));

  const show = (next: Month) =>
    void navigate({ search: next === currentMonth ? {} : { month: next }, replace: true, resetScroll: false });
  const edit = (categoryId: string | null) => {
    setChosen(categoryId);
    setOpen("amount");
  };

  return (
    <>
      <MonthPicker month={month} months={months} titleOf={titleOf} onChange={show} />
      {uses.length > 0 ? (
        <BudgetList uses={uses} {...(isOwner && { onPress: ({ categoryId }) => edit(categoryId) })} />
      ) : (
        <EmptyState message={isOwner ? t("empty.none") : t("empty.viewer", { month: titleOf(month) })} />
      )}
      {isOwner && options.length > 0 ? (
        <Button variant="slate" className="justify-self-start" onClick={() => setOpen("choose")}>
          {t("add")}
        </Button>
      ) : null}
      <Drawer open={open === "choose"} onOpenChange={(isOpen) => setOpen(isOpen ? "choose" : null)}>
        <OptionList
          title={t("choose")}
          options={options}
          value={null}
          onChoose={(value) => edit(value === ALL ? null : value)}
        />
      </Drawer>
      <BudgetSheet
        title={nameOf(chosen)}
        open={open === "amount"}
        onOpenChange={(isOpen) => setOpen(isOpen ? "amount" : null)}
        amount={ofMonth.get(chosen)?.amountCentavos ?? null}
        month={titleOf(month)}
        onSave={(amountCentavos) => {
          setOpen(null);
          void save({ categoryId: chosen, month, amountCentavos });
        }}
        onRemove={() => {
          setOpen(null);
          void remove(chosen);
        }}
      />
    </>
  );
}
