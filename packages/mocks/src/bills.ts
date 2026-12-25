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

/** Two months ago, last month, this month. Null means that the bill has not arrived. */
type Amounts = readonly [Centavos, Centavos, Centavos | null];

type BillStory = {
  name: string;
  provider: string | null;
  categoryId: Bill["categoryId"];
  accountLabel?: string;
  sameAmount?: Centavos;
  dueThisMonth: (today: LocalDate) => LocalDate;
  amounts: Amounts;
  usage?: { unit: Usage["unit"]; quantities: readonly [number, number, number | null] };
  paidBy: string;
  method: PaymentMethod;
  /** What was paid toward each period, in parts. */
  payments: readonly [readonly Centavos[], readonly Centavos[], readonly Centavos[]];
};

const inDays =
  (days: number) =>
  (today: LocalDate): LocalDate =>
    addDays(today, days);
const firstOfMonth = (today: LocalDate): LocalDate => `${today.slice(0, 7)}-01`;

/** Each bill shows one state. Item 61 in build-plan.md lists them. */
const stories: readonly BillStory[] = [
  {
    // Due soon, with usage
    name: "Electricity",
    provider: "Meralco",
    categoryId: "electricity",
    accountLabel: "ending 4417",
    dueThisMonth: inDays(3),
    amounts: [2687_40, 2561_90, 2450_75],
    usage: { unit: "kWh", quantities: [231, 220, 211] },
    paidBy: LIZA,
    method: "gcash",
    payments: [[2687_40], [2561_90], []],
  },
  {
    // Overdue
    name: "Internet",
    provider: "PLDT",
    categoryId: "internet",
    sameAmount: 1699_00,
    dueThisMonth: inDays(-5),
    amounts: [1699_00, 1699_00, 1699_00],
    paidBy: MARCO,
    method: "maya",
    payments: [[1699_00], [1699_00], []],
  },
  {
    // Amount not known yet
    name: "Water",
    provider: "Maynilad",
    categoryId: "water",
    dueThisMonth: inDays(6),
    amounts: [486_20, 512_35, null],
    usage: { unit: "m³", quantities: [18, 19, null] },
    paidBy: LIZA,
    method: "cash",
    payments: [[486_20], [512_35], []],
  },
  {
    // Always paid on the 1st
    name: "Rent",
    provider: null,
    categoryId: "rent",
    sameAmount: 9500_00,
    dueThisMonth: firstOfMonth,
    amounts: [9500_00, 9500_00, 9500_00],
    paidBy: LIZA,
    method: "bank",
    payments: [[9500_00], [9500_00], [9500_00]],
  },
  {
    // Paid in two parts last month, half paid now
    name: "School fees",
    provider: null,
    categoryId: "tuition",
    sameAmount: 4200_00,
    dueThisMonth: inDays(10),
    amounts: [4200_00, 4200_00, 4200_00],
    paidBy: LIZA,
    method: "cash",
    payments: [[4200_00], [2000_00, 2200_00], [2000_00]],
  },
  {
    // Upcoming
    name: "Postpaid plan",
    provider: "Globe",
    categoryId: "mobile",
    sameAmount: 599_00,
    dueThisMonth: inDays(13),
    amounts: [599_00, 599_00, 599_00],
    paidBy: MARCO,
    method: "gcash",
    payments: [[599_00], [599_00], []],
  },
];

export function createSampleBills(today: LocalDate) {
  const bills: Bill[] = [];
  const billPeriods: BillPeriod[] = [];
  const payments: Payment[] = [];

  stories.forEach((story, storyIndex) => {
    const billId = sampleId("B", storyIndex + 1);
    const firstDueOn = addMonths(story.dueThisMonth(today), -2);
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

      const parts = story.payments[month] ?? [];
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
