import type { LookupResult } from "../lookups/runLookup";
import type { AskAnswer } from "../schemas";
import { dueDateAnswer } from "./billAnswers";
import { budgetAnswer, expensesAnswer, spentAnswer } from "./moneyAnswers";
import { type AnswerWords, answer } from "./words";

/** What a lookup found, in fixed words. It takes the place of an answer that did not pass the checks. */
export function plainAnswer(result: LookupResult, words: AnswerWords): AskAnswer {
  switch (result.name) {
    case "list_bills": {
      const billIds = new Set(result.rows.map(({ billId }) => billId));
      if (billIds.size <= 1) return dueDateAnswer(result, words);
      const periods = result.records.filter(({ entity }) => entity === "billPeriods");
      return answer([words.t("answer.records")], periods);
    }
    case "get_spending":
      return spentAnswer(result, words);
    case "get_budget":
      return budgetAnswer(result, null, words);
    case "find_expenses":
      return expensesAnswer(result, words);
  }
}
