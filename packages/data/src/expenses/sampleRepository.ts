import { ok } from "@listbud/domain";
import { isInRange, newestFirst } from "../dateRange";
import type { ExpenseRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";

export function createSampleExpenses({ expenses }: SampleStore): ExpenseRepository {
  return {
    async list(filter = {}) {
      const search = filter.search?.trim().toLowerCase() ?? "";
      const matches = expenses
        .list()
        .filter(
          ({ spentOn, categoryId, merchant, note }) =>
            isInRange(spentOn, filter) &&
            (filter.categoryId ?? categoryId) === categoryId &&
            `${merchant}\n${note}`.toLowerCase().includes(search),
        );
      return ok(matches.sort(newestFirst(({ spentOn }) => spentOn)));
    },
    get: async (id) => expenses.find(id),
    save: async (input) => expenses.save(input),
    remove: async (id) => expenses.remove(id),
  };
}
