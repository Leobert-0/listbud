import { categoryPreferenceSchema } from "@listbud/domain";
import { attempt, dataOf } from "../local/attempt";
import { findHouseholdId, requireHouseholdId } from "../local/currentHousehold";
import type { LocalTables } from "../local/localTables";
import { noteChange } from "../local/noteChange";
import type { CategoryRepository } from "../repositories";
import { validate } from "../validate";
import { mergeCategories } from "./mergeCategories";

export function createLocalCategories({ db, customCategories }: LocalTables): CategoryRepository {
  return {
    list: () =>
      attempt("[data/categories.list]", async () => {
        const householdId = await findHouseholdId(db);
        const preferences =
          householdId === undefined ? [] : await db.categoryPreferences.where({ householdId }).toArray();
        return mergeCategories(preferences, await customCategories.list());
      }),
    saveCustom: (input) => attempt("[data/categories.saveCustom]", () => customCategories.save(input)),
    removeCustom: (id) => attempt("[data/categories.removeCustom]", () => customCategories.remove(id)),
    setPreference: (input) =>
      attempt("[data/categories.setPreference]", () =>
        db.transaction("rw", [db.categoryPreferences, db.outbox, db.syncState], async () => {
          const householdId = await requireHouseholdId(db);
          const existing = await db.categoryPreferences.get([householdId, input.builtInId]);
          const synced = { householdId, rev: existing?.rev ?? 0, updatedAt: new Date().toISOString(), deletedAt: null };
          const record = { ...input, ...synced };
          const checked = dataOf(validate(categoryPreferenceSchema, record, "[data/categories.setPreference]"));
          await db.categoryPreferences.put(checked);
          const entityId = `${householdId}_${checked.builtInId}`;
          await noteChange(db, "categoryPreferences", entityId, existing ? "update" : "insert");
        }),
      ),
  };
}
