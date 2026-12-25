import { categoryPreferenceSchema, ok } from "@listbud/domain";
import type { CategoryRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { validate } from "../validate";
import { mergeCategories } from "./mergeCategories";

export function createSampleCategories({ current, preferences, customCategories }: SampleStore): CategoryRepository {
  const keyFor = (builtInId: string) => `${current.household.id}_${builtInId}`;
  const ownPreferences = () =>
    [...preferences.values()].filter(({ householdId }) => householdId === current.household.id);
  return {
    list: async () => ok(mergeCategories(ownPreferences(), customCategories.list())),
    saveCustom: async (input) => customCategories.save(input),
    removeCustom: async (id) => customCategories.remove(id),
    async setPreference(input) {
      const synced = {
        householdId: current.household.id,
        rev: 0,
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      };
      const checked = validate(
        categoryPreferenceSchema,
        { ...input, ...synced },
        "[data/sample.categories.setPreference]",
      );
      if (!checked.ok) return checked;
      preferences.set(keyFor(checked.data.builtInId), checked.data);
      return ok(undefined);
    },
  };
}
