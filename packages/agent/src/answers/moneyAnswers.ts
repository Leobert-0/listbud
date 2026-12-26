import { formatPesos } from "@listbud/domain";
import type { ExpensesFound } from "../lookups/findExpenses";
import type { BudgetFound } from "../lookups/getBudget";
import type { SpendingFound } from "../lookups/getSpending";
import type { AskAnswer } from "../schemas";
import { type AnswerWords, answer, dateIn, monthIn, whenIn } from "./words";

/** A sentence for each. More would be a list, and Budgets is that. */
const BUDGETS_SAID = 5;

/** "How much did we spend on groceries last month?" */
export function spentAnswer(found: SpendingFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  const { from, to, category, totalCentavos, count, records } = found;
  const when = whenIn(words, from, to);
  const amount = formatPesos(totalCentavos);
  if (category) {
    const key = count === 0 ? "answer.spent.nothingCategory" : "answer.spent.category";
    return answer([t(key, { amount, category: category.name, when })], records);
  }
  return answer([t(count === 0 ? "answer.spent.nothing" : "answer.spent.total", { amount, when })], records);
}

/** "How much is left in the grocery budget?" Without a category, the budget of everything, or else each of them. */
export function budgetAnswer(
  { month, budgets }: BudgetFound,
  category: { id: string; name: string } | null,
  words: AnswerWords,
): AskAnswer {
  const { t } = words;
  const name = monthIn(words, month);
  if (budgets.length === 0 && !category) return answer([t("answer.budget.none", { month: name })]);
  const wanted = category ? budgets.filter((row) => row.category?.id === category.id) : budgets;
  const [one] = category || wanted.length === 1 ? wanted : wanted.filter((row) => row.category === null);
  if (one) {
    const over = one.overCentavos > 0;
    const sentence = t(over ? "answer.budget.over" : "answer.budget.left", {
      amount: formatPesos(over ? one.overCentavos : one.leftCentavos),
      category: one.category?.name ?? t("answer.budget.all"),
      month: name,
      spent: formatPesos(one.spentCentavos),
      limit: formatPesos(one.limitCentavos),
    });
    return answer([sentence]);
  }
  if (category) return answer([t("answer.budget.noneCategory", { category: category.name, month: name })]);
  const lines = wanted.slice(0, BUDGETS_SAID).map((row) => {
    const over = row.overCentavos > 0;
    return t(over ? "answer.budget.lineOver" : "answer.budget.lineLeft", {
      category: row.category?.name ?? t("answer.budget.all"),
      amount: formatPesos(over ? row.overCentavos : row.leftCentavos),
    });
  });
  return answer([t("answer.budget.several", { month: name }), ...lines]);
}

/** "When did we last buy cooking gas?" */
export function lastBoughtAnswer(found: ExpensesFound, words: AnswerWords): AskAnswer {
  const [latest] = found.rows;
  const [record] = found.records;
  if (!latest || !record) return answer([words.t("answer.expenses.none")]);
  const amount = formatPesos(latest.amountCentavos);
  const date = dateIn(words, latest.spentOn);
  return answer(
    [words.t("answer.expenses.last", { name: latest.merchant || latest.category, amount, date })],
    [record],
  );
}

/** Every expense that fits. */
export function expensesAnswer(found: ExpensesFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  const [latest] = found.rows;
  if (!latest) return answer([t("answer.expenses.none")]);
  const date = dateIn(words, latest.spentOn);
  if (found.count === 1) {
    const name = latest.merchant || latest.category;
    const amount = formatPesos(latest.amountCentavos);
    return answer([t("answer.expenses.one", { name, amount, date })], found.records);
  }
  const amount = formatPesos(found.totalCentavos);
  return answer([t("answer.expenses.several", { count: found.count, amount, date })], found.records);
}
