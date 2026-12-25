import {
  type Bill,
  type BillPeriod,
  billPeriodSchema,
  billSchema,
  type Expense,
  expenseSchema,
  type LocalDate,
  type Payment,
  paymentSchema,
} from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { billMonths, stillToPay } from "./billList";
import { billSummaries, currentSummary, nextDue } from "./billSummary";
import { ledgerEntries } from "./ledgerEntries";
import { monthsUpTo, monthTotals, sameDaysLastMonth } from "./monthTotals";
import { billPeriodId } from "./recurrence";

const TODAY = "2026-12-25";
const synced = { householdId: "h", rev: 1, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
const deleted = { deletedAt: "2026-12-02T00:00:00.000Z" };

const bill = (id: string, categoryId = "electricity"): Bill =>
  billSchema.parse({ id, name: id, categoryId, recurrence: { frequency: "monthly", firstDueOn: TODAY }, ...synced });
const period = (billId: string, dueOn: LocalDate, amountCentavos: number | null = 1000_00): BillPeriod =>
  billPeriodSchema.parse({ id: billPeriodId(billId, dueOn), billId, dueOn, amountCentavos, ...synced });
let count = 0;
const payment = (to: BillPeriod, amountCentavos: number, paidOn: LocalDate, extra = {}): Payment => {
  count += 1;
  return paymentSchema.parse({ id: `p${count}`, billPeriodId: to.id, amountCentavos, paidOn, ...synced, ...extra });
};
const expense = (amountCentavos: number, spentOn: LocalDate, extra = {}): Expense => {
  count += 1;
  return expenseSchema.parse({
    id: `e${count}`,
    categoryId: "groceries",
    amountCentavos,
    spentOn,
    ...synced,
    ...extra,
  });
};

describe("ledgerEntries", () => {
  const december = period("meralco", "2026-12-28");
  const range = { from: "2026-12-01", to: "2026-12-31" };

  it("joins payments and expenses, and gives a payment the category of its bill", () => {
    const entries = ledgerEntries({
      ...range,
      bills: [bill("meralco")],
      payments: [payment(december, 500_25, "2026-12-20")],
      expenses: [expense(120_50, "2026-12-01")],
    });
    expect(entries).toEqual([
      { id: "p1", date: "2026-12-20", categoryId: "electricity", amount: 500_25, source: "payment" },
      { id: "e2", date: "2026-12-01", categoryId: "groceries", amount: 120_50, source: "expense" },
    ]);
  });

  it("keeps both end days, and leaves out other days and deleted records", () => {
    const entries = ledgerEntries({
      ...range,
      bills: [bill("meralco")],
      payments: [payment(december, 1_00, "2026-12-31"), payment(december, 2_00, "2026-12-10", deleted)],
      expenses: [expense(4_00, "2026-11-30"), expense(8_00, "2027-01-01"), expense(16_00, "2026-12-10", deleted)],
    });
    expect(entries.map(({ amount }) => amount)).toEqual([1_00]);
  });

  it("counts a payment under other when its bill is gone", () => {
    const [entry] = ledgerEntries({ ...range, bills: [], payments: [payment(december, 1_00, TODAY)], expenses: [] });
    expect(entry?.categoryId).toBe("other");
  });
});

describe("month totals", () => {
  const entriesOf = (...expenses: Expense[]) =>
    ledgerEntries({ from: "2026-01-01", to: "2026-12-31", bills: [], payments: [], expenses });

  it("lists six months over a new year", () => {
    expect(monthsUpTo("2027-02-28", 6)).toEqual(["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("adds to the centavo and keeps a month without records", () => {
    const entries = entriesOf(expense(10, "2026-10-31"), expense(20, "2026-12-01"), expense(33_33, "2026-12-31"));
    expect(monthTotals(entries, ["2026-10", "2026-11", "2026-12"])).toEqual([
      { month: "2026-10", amount: 10 },
      { month: "2026-11", amount: 0 },
      { month: "2026-12", amount: 33_53 },
    ]);
  });

  it("compares with the same days of the month before", () => {
    const entries = entriesOf(expense(1_00, "2026-11-01"), expense(2_00, "2026-11-25"), expense(4_00, "2026-11-26"));
    expect(sameDaysLastMonth(entries, TODAY)).toEqual({ month: "2026-11", amount: 3_00 });
  });

  it("ends on the last day of a shorter month", () => {
    const entries = entriesOf(expense(1_00, "2026-02-28"), expense(2_00, "2026-03-01"));
    expect(sameDaysLastMonth(entries, "2026-03-31")).toEqual({ month: "2026-02", amount: 1_00 });
  });

  it("has nothing to compare when those days have no records", () => {
    expect(sameDaysLastMonth(entriesOf(expense(4_00, "2026-11-26")), TODAY)).toBeNull();
  });
});

describe("bill summaries", () => {
  const summarize = (periods: BillPeriod[], payments: Payment[] = []) =>
    billSummaries({ bills: [bill("a"), bill("b"), bill("c")], periods, payments, today: TODAY });

  it("puts overdue first, the oldest before the others, and paid last", () => {
    const paid = period("a", "2026-12-01");
    const list = summarize(
      [
        paid,
        period("b", "2026-12-28"),
        period("a", "2026-12-20"),
        period("c", "2026-11-20"),
        period("c", "2027-01-20"),
      ],
      [payment(paid, 1000_00, "2026-12-01")],
    );
    expect(list.map(({ period: { dueOn }, status }) => `${dueOn} ${status}`)).toEqual([
      "2026-11-20 overdue",
      "2026-12-20 overdue",
      "2026-12-28 due-soon",
      "2027-01-20 upcoming",
      "2026-12-01 paid",
    ]);
  });

  it("adds the parts of a payment, and leaves deleted ones out", () => {
    const due = period("a", "2026-12-28");
    const [summary] = summarize(
      [due],
      [
        payment(due, 300_00, "2026-12-22"),
        payment(due, 200_00, "2026-12-10"),
        payment(due, 500_00, "2026-12-24", deleted),
      ],
    );
    expect(summary).toMatchObject({ paidCentavos: 500_00, paidOn: "2026-12-22", status: "due-soon" });
  });
});

describe("an ended bill", () => {
  const ended = billSchema.parse({
    ...bill("a"),
    recurrence: { frequency: "monthly", firstDueOn: "2026-11-28", lastDueOn: "2026-12-28" },
  });
  const later = period("a", "2027-01-28");
  const summarize = (payments: Payment[]) =>
    billSummaries({
      bills: [ended],
      periods: [period("a", "2026-11-28"), period("a", "2026-12-28"), later],
      payments,
      today: TODAY,
    }).map(({ period: { dueOn } }) => dueOn);

  it("keeps its last day and the ones before, and drops the ones after", () => {
    expect(summarize([])).toEqual(["2026-11-28", "2026-12-28"]);
  });

  it("keeps a later one that was paid already", () => {
    expect(summarize([payment(later, 100_00, TODAY)])).toContain("2027-01-28");
  });
});

describe("currentSummary", () => {
  const current = (periods: BillPeriod[], payments: Payment[] = []) =>
    currentSummary(billSummaries({ bills: [bill("a")], periods, payments, today: TODAY }))?.period.dueOn;
  const [october, november, january] = ["2026-10-28", "2026-11-28", "2027-01-28"].map((dueOn) => period("a", dueOn));

  it("is the oldest unpaid one, then the latest, and nothing for a bill without periods", () => {
    if (!october || !november || !january) throw new Error("The periods are missing");
    const paid = [october, november, january].map((due) => payment(due, 1000_00, TODAY));
    expect(current([january, november, october], paid.slice(0, 1))).toBe("2026-11-28");
    expect(current([january, november, october], paid)).toBe("2027-01-28");
    expect(current([])).toBeUndefined();
  });
});

describe("nextDue", () => {
  const next = (...periods: BillPeriod[]) =>
    nextDue(billSummaries({ bills: [bill("a"), bill("b"), bill("c")], periods, payments: [], today: TODAY }), TODAY);

  it("chooses the oldest overdue bill and counts the others", () => {
    const result = next(period("a", TODAY), period("b", "2026-12-24"), period("c", "2026-12-01"));
    expect(result).toMatchObject({ kind: "bill", moreOverdue: 1, summary: { bill: { id: "c" } } });
  });

  it("chooses the soonest when nothing is overdue, even without an amount", () => {
    const result = next(period("a", "2027-01-24"), period("b", TODAY, null));
    expect(result).toMatchObject({ kind: "bill", moreOverdue: 0, summary: { bill: { id: "b" } } });
  });

  it("says when the next one is when that is more than 30 days away", () => {
    expect(next(period("a", "2027-01-24")).kind).toBe("bill");
    expect(next(period("a", "2027-01-25"))).toEqual({ kind: "later", dueOn: "2027-01-25" });
  });

  it("has none without bills", () => {
    expect(next()).toEqual({ kind: "none" });
  });
});

describe("the list of bills", () => {
  const summarize = (periods: BillPeriod[], payments: Payment[] = []) =>
    billSummaries({ bills: [bill("a"), bill("b"), bill("c")], periods, payments, today: TODAY });

  it("starts with the months that need a payment, and ends with the finished ones", () => {
    const october = period("a", "2026-10-20");
    const november = period("a", "2026-11-20");
    const december = period("a", "2026-12-01");
    const months = billMonths(
      summarize(
        [october, november, december, period("b", "2026-12-28"), period("c", "2026-09-10"), period("b", "2027-01-28")],
        [
          payment(october, 1000_00, "2026-10-20"),
          payment(november, 1000_00, "2026-11-20"),
          payment(december, 1000_00, "2026-12-01"),
        ],
      ),
      TODAY,
    );
    expect(months.map(({ month }) => month)).toEqual(["2026-09", "2026-12", "2027-01", "2026-11", "2026-10"]);
    expect(months[1]?.summaries.map(({ period: { dueOn } }) => dueOn)).toEqual(["2026-12-28", "2026-12-01"]);
  });

  it("adds what is left up to the end of the month, with older overdue bills", () => {
    const partPaid = period("a", "2026-12-31", 2450_75);
    const paid = period("b", "2026-12-01");
    const summaries = summarize(
      [partPaid, paid, period("c", "2026-11-20", 300_00), period("b", "2027-01-01"), period("c", "2026-12-30", null)],
      [payment(partPaid, 1950_75, "2026-12-20"), payment(paid, 1000_00, "2026-12-01")],
    );
    expect(stillToPay(summaries, TODAY)).toEqual({ amount: 800_00, withoutAmount: 1 });
  });

  it("is zero when everything is paid", () => {
    const paid = period("a", "2026-12-01");
    const summaries = summarize([paid], [payment(paid, 1200_00, "2026-12-01")]);
    expect(stillToPay(summaries, TODAY)).toEqual({ amount: 0, withoutAmount: 0 });
  });
});
