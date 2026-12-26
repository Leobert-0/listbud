import {
  addDays,
  addMonths,
  type BuiltInCategoryId,
  type Centavos,
  type Expense,
  type LocalDate,
  type PaymentMethod,
  sumCentavos,
} from "@listbud/domain";
import type { Random } from "./random";
import { LIZA, MARCO, sampleId, syncedOn } from "./records";

const MONTHS = 6;
/** Twelve expenses in 17 days. */
const DAYS_BETWEEN = 17 / 12;
export const GROCERIES_BUDGET: Centavos = 6000_00;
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

/** Repeats through the expenses, so the common categories come up more often. */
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

/** Newest first, for this month and the five before it. The newest is always from today. */
export function createSampleExpenses(random: Random, today: LocalDate): Expense[] {
  const from = `${addMonths(today, 1 - MONTHS).slice(0, 7)}-01`;
  const days: LocalDate[] = [];
  for (let day = today; day >= from; day = addDays(today, -Math.floor(days.length * DAYS_BETWEEN))) days.push(day);
  const expenses = days.map((spentOn, index): Expense => {
    const { categoryId, shops, fromCentavos, toCentavos } = pattern[index % pattern.length] ?? pattern[0];
    return {
      id: sampleId("E", days.length - index),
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
  return passBudgetOnce(expenses, today);
}

/** The groceries pass their budget in one month only: this one, or the one before while this one is young. */
function passBudgetOnce(expenses: Expense[], today: LocalDate): Expense[] {
  const isYoung = Number(today.slice(8)) < 20;
  const monthOverBudget = (isYoung ? addMonths(today, -1) : today).slice(0, 7);
  const isGroceriesOf = (month: string) => (expense: Expense) =>
    expense.categoryId === "groceries" && expense.spentOn.startsWith(month);
  return expenses.map((expense) => {
    const month = expense.spentOn.slice(0, 7);
    if (!isGroceriesOf(month)(expense)) return expense;
    const total = sumCentavos(expenses.filter(isGroceriesOf(month)).map(({ amountCentavos }) => amountCentavos));
    const wanted =
      month === monthOverBudget ? Math.max(total, GROCERIES_BUDGET * 1.1) : Math.min(total, GROCERIES_BUDGET * 0.9);
    const steps = Math.round((expense.amountCentavos * wanted) / total / AMOUNT_STEP);
    return { ...expense, amountCentavos: steps * AMOUNT_STEP };
  });
}
