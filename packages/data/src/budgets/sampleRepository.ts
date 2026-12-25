import { ok } from "@listbud/domain";
import type { BudgetRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";

export function createSampleBudgets({ budgets }: SampleStore): BudgetRepository {
  return {
    list: async () =>
      ok(budgets.list().sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id))),
    save: async (input) => budgets.save(input),
    remove: async (id) => budgets.remove(id),
  };
}
