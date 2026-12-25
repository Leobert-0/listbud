import { attempt } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { BudgetRepository } from "../repositories";
import { oldestMonthFirst } from "./order";

export function createLocalBudgets({ budgets }: LocalTables): BudgetRepository {
  return {
    list: () => attempt("[data/budgets.list]", async () => (await budgets.list()).sort(oldestMonthFirst)),
    save: (input) => attempt("[data/budgets.save]", () => budgets.save(input)),
    remove: (id) => attempt("[data/budgets.remove]", () => budgets.remove(id)),
  };
}
