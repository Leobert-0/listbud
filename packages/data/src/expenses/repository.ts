import { attempt } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { ExpenseRepository } from "../repositories";
import { filterExpenses } from "./filter";

export function createLocalExpenses({ expenses }: LocalTables): ExpenseRepository {
  return {
    list: (filter = {}) =>
      attempt("[data/expenses.list]", async () => filterExpenses(await expenses.list(filter), filter)),
    get: (id) => attempt("[data/expenses.get]", () => expenses.find(id)),
    save: (input, options) => attempt("[data/expenses.save]", () => expenses.save(input, options)),
    remove: (id) => attempt("[data/expenses.remove]", () => expenses.remove(id)),
  };
}
