import { ok } from "@listbud/domain";
import type { ExpenseRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { filterExpenses } from "./filter";

export function createSampleExpenses({ expenses }: SampleStore): ExpenseRepository {
  return {
    list: async (filter = {}) => ok(filterExpenses(expenses.list(), filter)),
    get: async (id) => expenses.find(id),
    save: async (input) => expenses.save(input),
    remove: async (id) => expenses.remove(id),
  };
}
