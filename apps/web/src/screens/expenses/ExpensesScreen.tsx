import { Button, DayGroup, EmptyState, ErrorNote, ExpenseRow, GroupedList, SearchField, ShowMore } from "@listbud/ui";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TABLE_ROOM, useRoom } from "@/layout/room";
import { findTab } from "@/layout/tabs";
import { useExpenseDays } from "@/lib/expenseQueries";
import { useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useListParts } from "@/lib/useListParts";
import { useTabSearch } from "@/lib/useTabSearch";
import { useToday } from "@/lib/useToday";
import { BillsSkeleton } from "@/screens/bills/BillsSkeleton";
import { ExpenseEntry } from "./ExpenseEntry";
import { ExpenseFilters } from "./ExpenseFilters";
import { ExpensesTable } from "./ExpensesTable";
import { type ExpensesSearch, filterOf } from "./expenseFilter";

const ENTRY_ROOM = 42;
const ALL_COLUMNS_ROOM = 48;

/** M-09, and W-04 where there is room for a table */
export function ExpensesScreen() {
  const { t } = useTranslation(["expenses", "errors"]);
  const today = useToday();
  const search = useTabSearch("/expenses");
  const navigate = useNavigate();
  // The address follows the letters a moment later, so the field keeps its own text.
  const [text, setText] = useState(search.q ?? "");
  const days = useExpenseDays(filterOf(search, today));
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();
  const room = useRoom();
  const hasPanel = useRouterState({ select: ({ location }) => findTab(location.pathname) === undefined });
  const { shown, showMore } = useListParts(days.data ?? [], {
    list: "expenses",
    of: JSON.stringify(search),
    rowsIn: ({ expenses }) => expenses.length,
  });

  if (days.isError) return <ErrorNote message={t(days.error.messageKey)} onRetry={() => void days.refetch()} />;
  if (days.isPending || !member) return <BillsSkeleton />;

  // A filter is not a screen: back leaves the tab, and the page stays where it is.
  const show = (next: ExpensesSearch) =>
    void navigate({ to: "/expenses", search: next, replace: true, resetScroll: false });
  const type = (next: string) => {
    setText(next);
    show({ ...search, q: next.trim() || undefined });
  };
  // The side panel can have the form for a new expense, and there is one at a time.
  const hasEntry = !hasPanel && member.role !== "viewer" && room >= ENTRY_ROOM;
  const isFiltered = Object.values(search).some(Boolean);
  const isEmpty = days.data.length === 0;

  if (isEmpty && !isFiltered && !days.isPlaceholderData) {
    return (
      <EmptyState
        message={t("empty.none")}
        action={
          member.role === "viewer" ? null : (
            <Button variant="slate" asChild>
              <Link to="/expenses/new">{t("empty.action")}</Link>
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      <SearchField label={t("search")} value={text} onChange={type} />
      <ExpenseFilters search={search} today={today} onChange={show} />
      {isEmpty ? (
        <EmptyState
          message={search.q ? t("empty.noMatch", { search: search.q }) : t("empty.noneFiltered")}
          action={
            <Button
              variant="slate"
              onClick={() => {
                setText("");
                show({});
              }}
            >
              {t("filter.clear")}
            </Button>
          }
        />
      ) : room >= TABLE_ROOM ? (
        <ExpensesTable
          expenses={days.data.flatMap(({ expenses }) => expenses)}
          today={today}
          rowsShown={shown.reduce((rows, { expenses }) => rows + expenses.length, 0)}
          hasPayer={hasEntry || room >= ALL_COLUMNS_ROOM}
          hasIcons={!hasEntry || room >= ALL_COLUMNS_ROOM}
          entry={hasEntry ? <ExpenseEntry today={today} /> : null}
        />
      ) : (
        <GroupedList>
          {shown.map(({ date, total, expenses }) => (
            <DayGroup key={date} date={date} today={today} total={total}>
              {expenses.map(({ id, merchant, categoryId, amountCentavos }) => (
                <ExpenseRow
                  key={id}
                  merchant={merchant}
                  category={categoryOf(categoryId)}
                  amount={amountCentavos}
                  onPress={() => void navigate({ to: "/expenses/$expenseId", params: { expenseId: id } })}
                />
              ))}
            </DayGroup>
          ))}
        </GroupedList>
      )}
      {showMore ? <ShowMore key={shown.length} onShow={showMore} /> : null}
    </div>
  );
}
