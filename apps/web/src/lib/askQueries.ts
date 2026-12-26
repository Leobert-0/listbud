import type { AskRecords, AskTurn } from "@listbud/agent";
import type { Category, Repositories } from "@listbud/data";
import type { LocalDate } from "@listbud/domain";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { queryKeys, unwrap } from "./queries";

async function readAskData(repositories: Repositories, today: LocalDate) {
  const [bills, periods, payments, expenses, budgets, receipts, categories] = await Promise.all([
    repositories.bills.list(),
    repositories.billPeriods.listByDueDate(),
    repositories.payments.list(),
    repositories.expenses.list(),
    repositories.budgets.list(),
    repositories.receipts.list(),
    repositories.categories.list(),
  ]);
  return {
    today,
    bills: unwrap(bills),
    periods: unwrap(periods),
    payments: unwrap(payments),
    expenses: unwrap(expenses),
    budgets: unwrap(budgets),
    receipts: unwrap(receipts),
    categories: unwrap(categories),
  };
}

/** Every record that Ask may look at. */
export const askDataQuery = (repositories: Repositories, today: LocalDate) =>
  queryOptions({ queryKey: queryKeys.ledger.ask(today), queryFn: () => readAskData(repositories, today) });

/**
 * The records as they are now, for one question. Not with fetchQuery(): that one joins a read that began earlier. It
 * also fails when the first read is cancelled, which happens just after the start, when the next bills are planned.
 */
export async function readForQuestion(queryClient: QueryClient, repositories: Repositories, today: LocalDate) {
  const data = await readAskData(repositories, today);
  queryClient.setQueryData(askDataQuery(repositories, today).queryKey, data);
  return data;
}
export type AskData = Omit<AskRecords, "categories"> & { categories: readonly Category[] };

export const withCategoryNames = (data: AskData, nameOf: (category: Category) => string): AskRecords => ({
  ...data,
  categories: data.categories.map((category) => ({ id: category.id, kind: category.kind, name: nameOf(category) })),
});

/** There is one conversation. */
const CONVERSATION_ID = "ask";

export const loadTurns = async ({ conversations }: Repositories): Promise<AskTurn[]> => {
  const all = unwrap(await conversations.list());
  return all.find(({ id }) => id === CONVERSATION_ID)?.turns ?? [];
};

export const saveTurns = ({ conversations }: Repositories, turns: readonly AskTurn[]) =>
  turns.length === 0
    ? conversations.remove(CONVERSATION_ID)
    : conversations.save({ id: CONVERSATION_ID, turns: [...turns] });
