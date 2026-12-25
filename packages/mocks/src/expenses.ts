import { addDays, type BuiltInCategoryId, type Expense, type LocalDate, type PaymentMethod } from "@listbud/domain";
import type { Random } from "./random";
import { LIZA, MARCO, sampleId, syncedOn } from "./records";

const EXPENSE_COUNT = 60;
const DAYS_COVERED = 85;
const AMOUNT_STEP = 25; // shops round to 25 centavos

type Shopping = {
  categoryId: BuiltInCategoryId;
  shops: readonly [string, ...string[]]; // invented names
  fromCentavos: number;
  toCentavos: number;
};

const groceries: Shopping = {
  categoryId: "groceries",
  shops: ["Suki Supermarket", "Bayan Public Market", "Tindahan ni Aling Nita"],
  fromCentavos: 180_00,
  toCentavos: 1850_00,
};
const transport: Shopping = {
  categoryId: "transport",
  shops: ["Jeepney fare", "Tricycle", "Bus fare"],
  fromCentavos: 13_00,
  toCentavos: 120_00,
};
const fuel: Shopping = {
  categoryId: "transport",
  shops: ["Mabilis Fuel Station"],
  fromCentavos: 300_00,
  toCentavos: 900_00,
};
const eatingOut: Shopping = {
  categoryId: "eating-out",
  shops: ["Lutong Bahay Carinderia", "Kanto Burger", "Pancit sa Plaza"],
  fromCentavos: 95_00,
  toCentavos: 780_00,
};

/** Repeats through the 60 expenses, so the common categories come up more often. */
const pattern: readonly [Shopping, ...Shopping[]] = [
  groceries,
  transport,
  eatingOut,
  { categoryId: "health", shops: ["Botika ng Bayan", "Bulacan Clinic"], fromCentavos: 60_00, toCentavos: 950_00 },
  groceries,
  transport,
  { categoryId: "home-supplies", shops: ["Tibay Hardware"], fromCentavos: 75_00, toCentavos: 1200_00 },
  groceries,
  eatingOut,
  transport,
  { categoryId: "cooking-gas", shops: ["Apoy LPG"], fromCentavos: 890_00, toCentavos: 980_00 },
  groceries,
  fuel,
  { categoryId: "other", shops: ["Barangay Hall", "Gift shop"], fromCentavos: 50_00, toCentavos: 500_00 },
  groceries,
];

const methods: readonly [PaymentMethod, ...PaymentMethod[]] = ["cash", "cash", "cash", "gcash", "maya", "card"];

/** Newest first. The newest is always from today. */
export function createSampleExpenses(random: Random, today: LocalDate): Expense[] {
  return Array.from({ length: EXPENSE_COUNT }, (_, index) => {
    const { categoryId, shops, fromCentavos, toCentavos } = pattern[index % pattern.length] ?? pattern[0];
    const spentOn = addDays(today, -Math.floor((index * DAYS_COVERED) / EXPENSE_COUNT));
    return {
      id: sampleId("E", EXPENSE_COUNT - index),
      amountCentavos: random.between(fromCentavos / AMOUNT_STEP, toCentavos / AMOUNT_STEP) * AMOUNT_STEP,
      categoryId,
      spentOn,
      merchant: random.pick(shops),
      method: random.pick(methods),
      paidBy: random.pick([LIZA, LIZA, MARCO]),
      note: "",
      ...syncedOn(spentOn),
    };
  });
}
