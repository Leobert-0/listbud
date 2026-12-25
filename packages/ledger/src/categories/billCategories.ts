import { DEFAULT_REMINDER_DAYS } from "../constants";
import type { CategoryDefinition } from "./contract";

/** In the order that screens show them. */
export const billCategories = [
  {
    id: "electricity",
    kind: "bill",
    nameKey: "categories:electricity.name",
    icon: "zap",
    usageUnit: "kWh",
    bill: { frequency: "monthly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: ["Meralco"] },
    searchWords: { en: ["electricity", "electric", "power", "light bill"], fil: ["kuryente", "ilaw", "meralco"] },
  },
  {
    id: "water",
    kind: "bill",
    nameKey: "categories:water.name",
    icon: "droplet",
    usageUnit: "m³",
    bill: { frequency: "monthly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: ["Maynilad", "Manila Water"] },
    searchWords: { en: ["water"], fil: ["tubig"] },
  },
  {
    id: "internet",
    kind: "bill",
    nameKey: "categories:internet.name",
    icon: "wifi",
    bill: {
      frequency: "monthly",
      reminderDaysBefore: DEFAULT_REMINDER_DAYS,
      providers: ["PLDT", "Converge", "Globe", "Sky"],
    },
    searchWords: { en: ["internet", "wifi", "broadband"], fil: [] },
  },
  {
    id: "mobile",
    kind: "bill",
    nameKey: "categories:mobile.name",
    icon: "smartphone",
    bill: {
      frequency: "monthly",
      reminderDaysBefore: DEFAULT_REMINDER_DAYS,
      providers: ["Globe", "Smart", "DITO", "TNT"],
    },
    searchWords: { en: ["mobile", "phone bill", "postpaid", "prepaid"], fil: ["load", "cellphone"] },
  },
  {
    id: "rent",
    kind: "bill",
    nameKey: "categories:rent.name",
    icon: "house",
    bill: { frequency: "monthly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: [] },
    searchWords: { en: ["rent", "housing", "condo dues"], fil: ["upa", "renta", "bahay"] },
  },
  {
    id: "loan",
    kind: "bill",
    nameKey: "categories:loan.name",
    icon: "landmark",
    bill: { frequency: "monthly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: ["Pag-IBIG", "SSS"] },
    searchWords: { en: ["loan", "credit card", "amortization"], fil: ["utang", "hulog"] },
  },
  {
    id: "insurance",
    kind: "bill",
    nameKey: "categories:insurance.name",
    icon: "shield-check",
    bill: { frequency: "yearly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: ["PhilHealth"] },
    searchWords: { en: ["insurance", "premium"], fil: ["seguro"] },
  },
  {
    id: "subscription",
    kind: "bill",
    nameKey: "categories:subscription.name",
    icon: "repeat",
    bill: {
      frequency: "monthly",
      reminderDaysBefore: DEFAULT_REMINDER_DAYS,
      providers: ["Netflix", "Spotify", "YouTube Premium"],
    },
    searchWords: { en: ["subscription", "streaming"], fil: [] },
  },
  {
    id: "tuition",
    kind: "bill",
    nameKey: "categories:tuition.name",
    icon: "graduation-cap",
    bill: { frequency: "quarterly", reminderDaysBefore: DEFAULT_REMINDER_DAYS, providers: [] },
    searchWords: { en: ["school fees", "school", "tuition"], fil: ["matrikula", "eskwela"] },
  },
] satisfies CategoryDefinition[];
