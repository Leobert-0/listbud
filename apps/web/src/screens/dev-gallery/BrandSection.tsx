import { Button, EmptyState, Logo, MonthWordmark } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

const months = Array.from({ length: 12 }, (_, index) => `2026-${String(index + 1).padStart(2, "0")}-01`);

export function BrandSection() {
  const { t } = useTranslation([
    "home",
    "bills",
    "expenses",
    "receipts",
    "reports",
    "budgets",
    "reminders",
    "sync",
    "household",
  ]);
  const search = "gulay";
  const lists: readonly { message: string; action?: string }[] = [
    { message: t("home:empty.noBills"), action: t("bills:empty.action") },
    { message: t("home:empty.noExpenses"), action: t("expenses:empty.action") },
    { message: t("bills:empty.none"), action: t("bills:empty.action") },
    { message: t("bills:empty.noMatch") },
    { message: t("bills:empty.noPayments") },
    { message: t("expenses:empty.none"), action: t("expenses:empty.action") },
    { message: t("expenses:empty.noMatch", { search }) },
    { message: t("receipts:empty.none"), action: t("receipts:empty.action") },
    { message: t("receipts:empty.noMatch", { search }) },
    { message: t("reports:empty.none"), action: t("reports:empty.action") },
    { message: t("budgets:empty.none"), action: t("budgets:empty.action") },
    { message: t("reminders:empty.none"), action: t("reminders:empty.action") },
    { message: t("sync:state.done") },
    { message: t("household:empty.alone"), action: t("household:empty.action") },
  ];

  return (
    <>
      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <Logo label="ListBud" />
          <Logo label="ListBud" variant="mark" />
          <span className="rounded-sm bg-navy p-4">
            <Logo label="ListBud" variant="on-dark" />
          </span>
        </div>
      </Section>
      <Section title="Month wordmark">
        <div className="-mx-4 overflow-hidden px-4">
          {months.map((month) => (
            <MonthWordmark key={month} month={month} />
          ))}
          <MonthWordmark month="2026-12-01" variant="full" />
        </div>
      </Section>
      <Section title="Empty lists">
        <div className="divide-y divide-hairline">
          {lists.map(({ message, action }) => (
            <EmptyState
              key={message}
              message={message}
              action={
                action ? (
                  <Button variant="slate" size="sm">
                    {action}
                  </Button>
                ) : null
              }
            />
          ))}
        </div>
      </Section>
    </>
  );
}
