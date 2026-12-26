import { monthOf } from "@listbud/ledger";
import {
  AskField,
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
import { appEnv } from "@/lib/appEnv";
import { useCategoryLookup, useCurrentMember, useHome } from "@/lib/queries";
import { useIsWide } from "@/lib/useIsWide";
import { useToday } from "@/lib/useToday";
import { useAsk } from "@/providers/AskProvider";
import { BillSummaryRow } from "@/screens/bills/BillSummaryRow";
import { BillsTable } from "@/screens/bills/BillsTable";
import { BudgetList } from "@/screens/budgets/BudgetList";
import { TodaysReminders } from "@/screens/reminders/TodaysReminders";
import { SpendingSection } from "@/screens/reports/SpendingSection";
import { HomeSkeleton } from "./HomeSkeleton";
import { NextDue } from "./NextDue";

const BILLS_SHOWN = 4;

/** M-04, and W-02 from 1024 px */
export function HomeScreen() {
  const { t } = useTranslation(["home", "errors", "expenses", "ask", "budgets"]);
  const today = useToday();
  const { setOpen: openAsk } = useAsk();
  const navigate = useNavigate();
  const home = useHome(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();
  const isWide = useIsWide();

  if (home.isError) return <ErrorNote message={t(home.error.messageKey)} onRetry={() => void home.refetch()} />;
  // The buttons depend on the person, and must not appear a moment after the rest.
  if (home.isPending || !member) return <HomeSkeleton />;
  const canEdit = member.role !== "viewer";

  const { hasBills, next, remindersToday, monthBills, months, sameDaysLastMonth, budgets, latestExpenses } = home.data;
  const exampleQuestion = () => {
    if (next.kind !== "bill") return t("ask:example.spent");
    if (next.summary.status === "overdue") return t("ask:example.overdue");
    return t("ask:example.due", { name: next.summary.bill.name });
  };

  const nextDue = <NextDue next={next} hasBills={hasBills} today={today} canEdit={canEdit} />;
  // The card above already says it about its own bill.
  const reminders = (
    <TodaysReminders
      reminders={remindersToday.filter(
        (summary) => next.kind !== "bill" || summary.period.id !== next.summary.period.id,
      )}
      categoryOf={categoryOf}
      today={today}
    />
  );
  const bills =
    monthBills.length > 0 ? (
      <section className="grid gap-3">
        <SectionHeading title={t("bills.title")} />
        {isWide ? (
          <BillsTable
            label={t("bills.title")}
            summaries={monthBills}
            columns={["name", "due", "toPay", "status"]}
            today={today}
          />
        ) : (
          <ListCard label={t("bills.title")}>
            {monthBills.slice(0, BILLS_SHOWN).map((summary) => (
              <BillSummaryRow key={summary.period.id} summary={summary} categoryOf={categoryOf} today={today} />
            ))}
          </ListCard>
        )}
        <SeeAll to="/bills">{t("bills.all")}</SeeAll>
      </section>
    ) : null;
  const spending = (
    <SpendingSection
      month={monthOf(today)}
      today={today}
      months={months}
      spent={months.at(-1)?.amount ?? 0}
      earlier={sameDaysLastMonth}
      onSelect={(month) => void navigate({ to: "/reports", search: month === monthOf(today) ? {} : { month } })}
    />
  );
  const budgetBars =
    budgets.length > 0 ? (
      <section className="grid gap-3">
        <SectionHeading title={t("budgets:title")} />
        <BudgetList uses={budgets} onPress={() => void navigate({ to: "/budgets" })} />
      </section>
    ) : null;
  const expenses =
    latestExpenses.length > 0 ? (
      <section className="grid gap-3">
        <SectionHeading title={t("expenses.title")} />
        <ListCard label={t("expenses.title")}>
          {latestExpenses.map(({ id, merchant, categoryId, spentOn, amountCentavos }) => (
            <ExpenseRow
              key={id}
              merchant={merchant}
              category={categoryOf(categoryId)}
              date={{ spentOn, today }}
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
    );

  const demoNotice = appEnv.publicDemo ? <p className="text-body text-ink-muted">{t("demo")}</p> : null;
  if (isWide) {
    return (
      <>
        {demoNotice}
        {/* Two columns as soon as the table fits in the left one. */}
        <div className="grid items-start gap-8 @min-[55rem]:grid-cols-12">
          <div className="grid gap-8 @min-[55rem]:col-span-7">
            {nextDue}
            {reminders}
            {bills}
          </div>
          <div className="grid gap-8 @min-[55rem]:col-span-5">
            {spending}
            {budgetBars}
            {expenses}
          </div>
        </div>
        <MonthWordmark month={today} variant="full" />
      </>
    );
  }
  return (
    <>
      {demoNotice}
      {nextDue}
      {reminders}
      {bills}
      {spending}
      {budgetBars}
      {expenses}
      <AskField example={exampleQuestion()} onPress={() => openAsk(true)} />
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
