import { monthOf } from "@listbud/ledger";
import type { AnswerWords } from "../answers/words";
import { runLookup } from "../lookups/runLookup";
import type { AskRecords } from "../records";
import { answerLocally } from "./answerLocally";

/** Questions that this household can ask now, the most useful first. Each one is tried before it is offered. */
export function workingQuestions(records: AskRecords, words: AnswerWords): string[] {
  const { t } = words;
  const bills = runLookup({ name: "list_bills", args: {} }, records);
  const budgets = runLookup({ name: "get_budget", args: { month: monthOf(records.today) } }, records);
  const unpaid =
    bills.ok && bills.data.name === "list_bills" ? bills.data.rows.filter(({ status }) => status !== "paid") : [];
  const next = unpaid.find(({ status }) => status !== "overdue");
  const budget =
    budgets.ok && budgets.data.name === "get_budget"
      ? budgets.data.budgets.find(({ category }) => category)
      : undefined;
  const questions = [
    ...(unpaid.some(({ status }) => status === "overdue") ? [t("example.overdue")] : []),
    ...(next ? [t("example.due", { name: next.name })] : []),
    t("example.spent"),
    ...(unpaid.length > 0 ? [t("example.toPay")] : []),
    ...(budget?.category ? [t("example.budget", { category: budget.category.name })] : []),
  ];
  return questions.filter((question) => answerLocally(question, records, words) !== null);
}
