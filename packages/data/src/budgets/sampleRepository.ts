import { ok } from "@listbud/domain";
import type { BudgetRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { oldestMonthFirst } from "./order";

export function createSampleBudgets({ budgets }: SampleStore): BudgetRepository {
  return {
    list: async () => ok(budgets.list().sort(oldestMonthFirst)),
    save: async (input) => budgets.save(input),
    remove: async (id) => budgets.remove(id),
  };
}
