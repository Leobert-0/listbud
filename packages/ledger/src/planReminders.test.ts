import type { Bill, BillPeriod, Payment } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { ensureBillPeriods, replanBillPeriods } from "./billPeriods";
import { billSummaries } from "./billSummary";
import { MAX_SCHEDULED_REMINDERS } from "./constants";
import { planReminders, remindersOn } from "./planReminders";

const synced = { householdId: "home", rev: 0, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
const TODAY = "2026-12-25";
/** Eight in the morning in Manila, one hour before the reminders. */
const EARLY = new Date("2026-12-25T00:00:00Z");

const internet: Bill = {
  id: "internet",
  name: "Internet",
  provider: null,
  categoryId: "internet",
  defaultAmountCentavos: 1699_00,
  recurrence: { frequency: "monthly", firstDueOn: "2026-12-28", lastDueOn: null },
  reminderDays: [3, 1, 0],
  accountLabel: null,
  notes: "",
  ...synced,
};
const periodsOf = (bill: Bill): BillPeriod[] =>
  ensureBillPeriods(bill, null, TODAY).map((period) => ({ ...period, ...synced }));
const payment = (billPeriodId: string, amountCentavos: number): Payment => ({
  id: `payment-${billPeriodId}`,
  billPeriodId,
  amountCentavos,
  paidOn: TODAY,
  method: "gcash",
  paidBy: null,
  reference: null,
  note: "",
  ...synced,
});

type Household = { bills?: Bill[]; periods?: BillPeriod[]; payments?: Payment[]; now?: Date; timeOfDay?: string };
/** As short text: the period, how many days before, and when. */
function plan({ bills = [internet], periods, payments = [], now = EARLY, timeOfDay }: Household = {}): string[] {
  const summaries = billSummaries({
    bills,
    periods: periods ?? bills.flatMap(periodsOf),
    payments,
    today: TODAY,
  });
  return planReminders({ summaries, now, ...(timeOfDay && { timeOfDay }) }).map(
    ({ billPeriodId, daysBefore, fireAt }) => `${billPeriodId} -${daysBefore} ${fireAt}`,
  );
}

const DECEMBER = [
  "internet_2026-12-28 -3 2026-12-25T01:00:00.000Z",
  "internet_2026-12-28 -1 2026-12-27T01:00:00.000Z",
  "internet_2026-12-28 -0 2026-12-28T01:00:00.000Z",
];
const JANUARY = [
  "internet_2027-01-28 -3 2027-01-25T01:00:00.000Z",
  "internet_2027-01-28 -1 2027-01-27T01:00:00.000Z",
  "internet_2027-01-28 -0 2027-01-28T01:00:00.000Z",
];

describe("planReminders", () => {
  it("plans nine in the morning in Manila, on the days that the bill says", () => {
    expect(plan()).toEqual([...DECEMBER, ...JANUARY]);
  });

  it("leaves out what is over, to the minute", () => {
    expect(plan({ now: new Date("2026-12-25T00:59:59Z") })).toHaveLength(6);
    expect(plan({ now: new Date("2026-12-25T01:00:00Z") })).toEqual([...DECEMBER.slice(1), ...JANUARY]);
  });

  it("follows another time of day", () => {
    expect(plan({ timeOfDay: "18:30" })[0]).toBe("internet_2026-12-28 -3 2026-12-25T10:30:00.000Z");
    // Half past six in the morning is still the day before in London.
    expect(plan({ timeOfDay: "06:30" })[0]).toBe("internet_2026-12-28 -1 2026-12-26T22:30:00.000Z");
  });

  it("stops when the bill is paid, and only for that month", () => {
    expect(plan({ payments: [payment("internet_2026-12-28", 1699_00)] })).toEqual(JANUARY);
  });

  it("goes on when only a part is paid, or the payment was deleted", () => {
    const part = payment("internet_2026-12-28", 1698_99);
    expect(plan({ payments: [part] })).toEqual([...DECEMBER, ...JANUARY]);
    const deleted = { ...payment("internet_2026-12-28", 1699_00), deletedAt: "2026-12-25T00:00:00.000Z" };
    expect(plan({ payments: [deleted] })).toEqual([...DECEMBER, ...JANUARY]);
  });

  it("reminds of a bill without an amount", () => {
    expect(plan({ bills: [{ ...internet, defaultAmountCentavos: null }] })).toEqual([...DECEMBER, ...JANUARY]);
  });

  it("stops after the last due date of an ended bill", () => {
    const ended = { ...internet, recurrence: { ...internet.recurrence, lastDueOn: "2026-12-28" } };
    expect(plan({ bills: [ended], periods: periodsOf(internet) })).toEqual(DECEMBER);
  });

  it("has nothing for a deleted bill whose periods are still there", () => {
    expect(plan({ bills: [], periods: periodsOf(internet) })).toEqual([]);
  });

  it("follows a changed due date and changed days", () => {
    const after: Bill = {
      ...internet,
      recurrence: { ...internet.recurrence, firstDueOn: "2026-12-30" },
      reminderDays: [1, 1],
    };
    const before = periodsOf(internet);
    const { save, remove } = replanBillPeriods({
      before: internet,
      after,
      periods: before,
      paidPeriodIds: new Set(),
      today: TODAY,
    });
    const removed = new Set(remove.map(({ id }) => id));
    const periods = [
      ...before.filter(({ id }) => !removed.has(id)),
      ...save.map((period) => ({ ...period, ...synced })),
    ];
    expect(plan({ bills: [after], periods })).toEqual([
      "internet_2026-12-30 -1 2026-12-29T01:00:00.000Z",
      "internet_2027-01-30 -1 2027-01-29T01:00:00.000Z",
    ]);
  });

  it("has none for a bill without reminders", () => {
    expect(plan({ bills: [{ ...internet, reminderDays: [] }] })).toEqual([]);
  });

  it("puts what is due first at the same time, and keeps the 50 soonest", () => {
    const bills = Array.from({ length: 20 }, (_, index) => ({ ...internet, id: `bill${index}` }));
    const planned = plan({ bills });
    expect(planned).toHaveLength(MAX_SCHEDULED_REMINDERS);
    const times = planned.map((line) => line.split(" ")[2] ?? "");
    expect(times).toEqual([...times].sort());
    expect(times.at(-1)).toBe("2026-12-28T01:00:00.000Z");

    const rent = { ...internet, id: "rent", recurrence: { ...internet.recurrence, firstDueOn: "2026-12-30" } };
    expect(plan({ bills: [rent, internet] }).slice(1, 3)).toEqual([
      "internet_2026-12-28 -1 2026-12-27T01:00:00.000Z",
      "rent_2026-12-30 -3 2026-12-27T01:00:00.000Z",
    ]);
  });
});

describe("remindersOn", () => {
  const on = (today: string, payments: Payment[] = []) =>
    remindersOn(billSummaries({ bills: [internet], periods: periodsOf(internet), payments, today }), today).map(
      ({ period }) => period.id,
    );
  it("has the bills of that day only, until they are paid", () => {
    expect(on("2026-12-25")).toEqual(["internet_2026-12-28"]);
    expect(on("2026-12-26")).toEqual([]);
    expect(on("2026-12-28")).toEqual(["internet_2026-12-28"]);
    expect(on("2026-12-29")).toEqual([]);
    expect(on("2026-12-28", [payment("internet_2026-12-28", 1699_00)])).toEqual([]);
  });
});
