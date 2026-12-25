import {
  AskField,
  BillRow,
  Button,
  EmptyState,
  ErrorNote,
  ExpenseRow,
  ListCard,
  MonthWordmark,
  SectionHeading,
} from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryLookup, useCurrentMember, useHome } from "@/lib/queries";
import { useToday } from "@/lib/useToday";
import { HomeSkeleton } from "./HomeSkeleton";
import { NextDue } from "./NextDue";
import { SpendingSection } from "./SpendingSection";

const BILLS_SHOWN = 4;

/** M-04 */
export function HomeScreen() {
  const { t } = useTranslation(["home", "errors", "expenses", "ask"]);
  const today = useToday();
  const navigate = useNavigate();
  const home = useHome(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();

  if (home.isError) return <ErrorNote message={t(home.error.messageKey)} onRetry={() => void home.refetch()} />;
  // The buttons depend on the person, and must not appear a moment after the rest.
  if (home.isPending || !member) return <HomeSkeleton />;
  const canEdit = member.role !== "viewer";

  const { hasBills, next, monthBills, months, sameDaysLastMonth, latestExpenses } = home.data;
  const exampleQuestion = () => {
    if (next.kind !== "bill") return t("ask:example.spent");
    if (next.summary.status === "overdue") return t("ask:example.overdue");
    return t("ask:example.due", { name: next.summary.bill.name });
  };

  return (
    <>
      <NextDue next={next} hasBills={hasBills} today={today} canEdit={canEdit} />

      {monthBills.length > 0 ? (
        <section className="grid gap-3">
          <SectionHeading title={t("bills.title")} />
          <ListCard label={t("bills.title")}>
            {monthBills.slice(0, BILLS_SHOWN).map(({ bill, period, paidCentavos, paidOn, status }) => (
              <BillRow
                key={period.id}
                name={bill.name}
                category={categoryOf(bill.categoryId)}
                dueOn={period.dueOn}
                today={today}
                amount={period.amountCentavos}
                paid={paidCentavos}
                paidOn={paidOn}
                status={status}
                onPress={() => void navigate({ to: "/bills/$billId", params: { billId: bill.id } })}
              />
            ))}
          </ListCard>
          <SeeAll to="/bills">{t("bills.all")}</SeeAll>
        </section>
      ) : null}

      <SpendingSection today={today} months={months} sameDaysLastMonth={sameDaysLastMonth} />

      {latestExpenses.length > 0 ? (
        <section className="grid gap-3">
          <SectionHeading title={t("expenses.title")} />
          <ListCard label={t("expenses.title")}>
            {latestExpenses.map(({ id, merchant, categoryId, spentOn, amountCentavos }) => (
              <ExpenseRow
                key={id}
                merchant={merchant}
                category={categoryOf(categoryId)}
                spentOn={spentOn}
                today={today}
                amount={amountCentavos}
                onPress={() => void navigate({ to: "/expenses/$expenseId", params: { expenseId: id } })}
              />
            ))}
          </ListCard>
          <SeeAll to="/expenses">{t("expenses.all")}</SeeAll>
        </section>
      ) : (
        <EmptyState
          message={t("empty.noExpenses")}
          action={
            canEdit ? (
              <Button variant="slate" asChild>
                <Link to="/expenses/new">{t("expenses:empty.action")}</Link>
              </Button>
            ) : null
          }
        />
      )}

      <AskField example={exampleQuestion()} onPress={() => void navigate({ to: "/ask" })} />
      <MonthWordmark month={today} />
    </>
  );
}

function SeeAll({ to, children }: { to: "/bills" | "/expenses"; children: ReactNode }) {
  return (
    <Button variant="link" className="justify-self-start" asChild>
      <Link to={to}>
        {children}
        <ArrowRight aria-hidden className="size-5 text-arrow-green" />
      </Link>
    </Button>
  );
}
