import {
  addDays,
  addMonths,
  type Bill,
  type BillPeriod,
  type Centavos,
  type LocalDate,
  type Payment,
  type PaymentMethod,
  type Usage,
} from "@listbud/domain";
import { LIZA, MARCO, sampleId, syncedOn } from "./records";

/** Six months: the first is five months ago, and the last is this month. */
type SixMonths<T> = readonly [T, T, T, T, T, T];

type BillStory = {
  name: string;
  provider: string | null;
  categoryId: Bill["categoryId"];
  accountLabel?: string;
  sameAmount?: Centavos;
  dueThisMonth: (today: LocalDate) => LocalDate;
  /** Null means that the bill has not arrived. */
  amounts: SixMonths<Centavos | null>;
  usage?: { unit: Usage["unit"]; quantities: SixMonths<number | null> };
  paidBy: string;
  method: PaymentMethod;
  /** In parts. The months before were paid at once. */
  paidLastMonth: readonly Centavos[];
  paidThisMonth: readonly Centavos[];
};

const MONTHS = 6;

const inDays =
  (days: number) =>
  (today: LocalDate): LocalDate =>
    addDays(today, days);
const firstOfMonth = (today: LocalDate): LocalDate => `${today.slice(0, 7)}-01`;

const always = (amount: Centavos): SixMonths<Centavos> => [amount, amount, amount, amount, amount, amount];

/** Each bill shows one state. Item 61 in build-plan.md lists them. */
const stories: readonly BillStory[] = [
  {
    // Due soon, with usage. Higher every month, and then down
    name: "Electricity",
    provider: "Meralco",
    categoryId: "electricity",
    accountLabel: "ending 4417",
    dueThisMonth: inDays(3),
    amounts: [1987_60, 2214_30, 2468_15, 2687_40, 2561_90, 2450_75],
    usage: { unit: "kWh", quantities: [171, 190, 212, 231, 220, 211] },
    paidBy: LIZA,
    method: "gcash",
    paidLastMonth: [2561_90],
    paidThisMonth: [],
  },
  {
    // Overdue
    name: "Internet",
    provider: "PLDT",
    categoryId: "internet",
    sameAmount: 1699_00,
    dueThisMonth: inDays(-5),
    amounts: always(1699_00),
    paidBy: MARCO,
    method: "maya",
    paidLastMonth: [1699_00],
    paidThisMonth: [],
  },
  {
    // Amount not known yet
    name: "Water",
    provider: "Maynilad",
    categoryId: "water",
    dueThisMonth: inDays(6),
    amounts: [498_75, 471_10, 505_40, 486_20, 512_35, null],
    usage: { unit: "m³", quantities: [18, 17, 19, 18, 19, null] },
    paidBy: LIZA,
    method: "cash",
    paidLastMonth: [512_35],
    paidThisMonth: [],
  },
  {
    // Always paid on the 1st
    name: "Rent",
    provider: null,
    categoryId: "rent",
    sameAmount: 9500_00,
    dueThisMonth: firstOfMonth,
    amounts: always(9500_00),
    paidBy: LIZA,
    method: "bank",
    paidLastMonth: [9500_00],
    paidThisMonth: [9500_00],
  },
  {
    // Paid in two parts last month, half paid now
    name: "School fees",
    provider: null,
    categoryId: "tuition",
    sameAmount: 4200_00,
    dueThisMonth: inDays(10),
    amounts: always(4200_00),
    paidBy: LIZA,
    method: "cash",
    paidLastMonth: [2000_00, 2200_00],
    paidThisMonth: [2000_00],
  },
  {
    // Upcoming
    name: "Postpaid plan",
    provider: "Globe",
    categoryId: "mobile",
    sameAmount: 599_00,
    dueThisMonth: inDays(13),
    amounts: always(599_00),
    paidBy: MARCO,
    method: "gcash",
    paidLastMonth: [599_00],
    paidThisMonth: [],
  },
];

export function createSampleBills(today: LocalDate) {
  const bills: Bill[] = [];
  const billPeriods: BillPeriod[] = [];
  const payments: Payment[] = [];

  stories.forEach((story, storyIndex) => {
    const billId = sampleId("B", storyIndex + 1);
    const firstDueOn = addMonths(story.dueThisMonth(today), 1 - MONTHS);
    bills.push({
      id: billId,
      name: story.name,
      provider: story.provider,
      categoryId: story.categoryId,
      defaultAmountCentavos: story.sameAmount ?? null,
      recurrence: { frequency: "monthly", firstDueOn, lastDueOn: null },
      reminderDays: [3, 1, 0],
      accountLabel: story.accountLabel ?? null,
      notes: "",
      ...syncedOn(addDays(firstDueOn, -14)),
    });

    story.amounts.forEach((amountCentavos, month) => {
      const dueOn = addMonths(firstDueOn, month);
      const billPeriodId = `${billId}_${dueOn}`;
      const quantity = story.usage?.quantities[month] ?? null;
      billPeriods.push({
        id: billPeriodId,
        billId,
        dueOn,
        amountCentavos,
        usage: story.usage && quantity !== null ? { quantity, unit: story.usage.unit } : null,
        ...syncedOn(addDays(dueOn, -14)),
      });

      const monthsAgo = MONTHS - 1 - month;
      const inFull = amountCentavos === null ? [] : [amountCentavos];
      const parts = monthsAgo === 0 ? story.paidThisMonth : monthsAgo === 1 ? story.paidLastMonth : inFull;
      parts.forEach((part, partIndex) => {
        const planned = addDays(dueOn, partIndex - parts.length + 1);
        const paidOn = planned < today ? planned : today;
        payments.push({
          id: sampleId("P", payments.length + 1),
          billPeriodId,
          amountCentavos: part,
          paidOn,
          method: story.method,
          paidBy: story.paidBy,
          reference: null,
          note: "",
          ...syncedOn(paidOn),
        });
      });
    });
  });
  return { bills, billPeriods, payments };
}
