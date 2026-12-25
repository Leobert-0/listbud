import type { BuiltInCategoryId, CategoryKind, Frequency, Usage } from "@listbud/domain";
import type { I18nKey } from "@listbud/i18n";

/** Lucide names from Approved Icons in ui-registry.md. A custom category chooses from the same list. */
export const categoryIconNames = [
  "zap",
  "droplet",
  "wifi",
  "smartphone",
  "house",
  "landmark",
  "shield-check",
  "repeat",
  "graduation-cap",
  "shopping-basket",
  "flame",
  "utensils",
  "bus",
  "heart-pulse",
  "wrench",
  "package",
] as const;
export type CategoryIconName = (typeof categoryIconNames)[number];

export type CategoryDefinition = {
  id: BuiltInCategoryId;
  kind: CategoryKind;
  nameKey: Extract<I18nKey, `categories:${string}.name`>;
  icon: CategoryIconName;
  /** Shows a usage field on bill periods. */
  usageUnit?: Usage["unit"];
  bill?: {
    frequency: Frequency;
    reminderDaysBefore: readonly number[];
    /** Text suggestions only, no logos. */
    providers: readonly string[];
  };
  /** For search and for Ask. */
  searchWords: { en: readonly string[]; fil: readonly string[] };
};
