import type { CategoryDefinition } from "./contract";

/** In the order that screens show them. */
export const expenseCategories = [
  {
    id: "groceries",
    kind: "expense",
    nameKey: "categories:groceries.name",
    icon: "shopping-basket",
    searchWords: { en: ["groceries", "grocery", "supermarket"], fil: ["pamimili", "palengke", "grocery store"] },
  },
  {
    id: "cooking-gas",
    kind: "expense",
    nameKey: "categories:cooking-gas.name",
    icon: "flame",
    searchWords: { en: ["cooking gas", "lpg"], fil: ["gasul"] },
  },
  {
    id: "eating-out",
    kind: "expense",
    nameKey: "categories:eating-out.name",
    icon: "utensils",
    searchWords: { en: ["eating out", "restaurant", "takeout", "fast food"], fil: ["kain sa labas", "kainan"] },
  },
  {
    id: "transport",
    kind: "expense",
    nameKey: "categories:transport.name",
    icon: "bus",
    searchWords: { en: ["transport", "fare", "fuel", "gasoline", "parking"], fil: ["pamasahe", "gasolina", "jeep"] },
  },
  {
    id: "health",
    kind: "expense",
    nameKey: "categories:health.name",
    icon: "heart-pulse",
    searchWords: { en: ["health", "medicine", "doctor", "pharmacy"], fil: ["gamot", "kalusugan", "botika"] },
  },
  {
    id: "home-supplies",
    kind: "expense",
    nameKey: "categories:home-supplies.name",
    icon: "wrench",
    searchWords: { en: ["home supplies", "repairs", "hardware"], fil: ["gamit sa bahay", "pagkukumpuni", "kumpuni"] },
  },
  {
    id: "other",
    kind: "expense",
    nameKey: "categories:other.name",
    icon: "package",
    searchWords: { en: ["other"], fil: ["iba pa"] },
  },
] satisfies CategoryDefinition[];
