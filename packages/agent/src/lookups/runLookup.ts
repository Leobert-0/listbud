import { err, ok, type Result } from "@listbud/domain";
import type { AskRecords } from "../records";
import { type AskToolCall, askToolCallSchema } from "../schemas";
import { type ExpensesFound, findExpenses } from "./findExpenses";
import { type BudgetFound, getBudget } from "./getBudget";
import { getSpending, type SpendingFound } from "./getSpending";
import { type BillsFound, listBills } from "./listBills";

export type LookupResult = BillsFound | SpendingFound | BudgetFound | ExpensesFound;

/** Checks a request, from the model too, and answers it from the records. Nothing here can write. */
export function runLookup(request: unknown, records: AskRecords): Result<LookupResult> {
  const call = askToolCallSchema.safeParse(request);
  if (!call.success) return refused(call.error);
  const result = run(call.data, records);
  return result ? ok(result) : refused("There is no such category");
}

function run(call: AskToolCall, records: AskRecords): LookupResult | null {
  switch (call.name) {
    case "list_bills":
      return listBills(call.args, records);
    case "get_spending":
      return getSpending(call.args, records);
    case "get_budget":
      return getBudget(call.args, records);
    case "find_expenses":
      return findExpenses(call.args, records);
  }
}

const refused = (cause: unknown) =>
  err({ code: "invalid-data", messageKey: "errors:ask.failed", context: "[agent/runLookup]", cause });
