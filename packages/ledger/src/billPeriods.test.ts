import type { Bill, BillPeriod, LocalDate, Recurrence } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { ensureBillPeriods, replanBillPeriods } from "./billPeriods";
import { billPeriodId } from "./recurrence";

const TODAY = "2026-12-25";
const synced = { householdId: "h1", rev: 0, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };

const billWith = (recurrence: Partial<Recurrence>, defaultAmountCentavos: number | null = 100_00): Bill => ({
  id: "b1",
  name: "Dues",
  provider: null,
  categoryId: "rent",
  defaultAmountCentavos,
  recurrence: { frequency: "monthly", firstDueOn: "2026-11-28", lastDueOn: null, ...recurrence },
  reminderDays: [],
  accountLabel: null,
  notes: "",
  ...synced,
});
const period = (dueOn: LocalDate, change: Partial<BillPeriod> = {}): BillPeriod => ({
  id: billPeriodId("b1", dueOn),
  billId: "b1",
  dueOn,
  amountCentavos: 100_00,
  usage: null,
  ...synced,
  ...change,
});
const DELETED = "2026-12-20T00:00:00.000Z";
const short = (list: readonly { dueOn: LocalDate; amountCentavos: number | null }[]) =>
  list.map(({ dueOn, amountCentavos }) => [dueOn, amountCentavos]);

describe("ensureBillPeriods", () => {
  it("makes a new bill's periods up to 60 days ahead, also the ones that were already due", () => {
    expect(short(ensureBillPeriods(billWith({}), null, TODAY))).toEqual([
      ["2026-11-28", 100_00],
      ["2026-12-28", 100_00],
      ["2027-01-28", 100_00],
    ]);
  });
  it("makes the ones that are missing after the app was closed for months", () => {
    const made = ensureBillPeriods(billWith({}, null), "2026-09-28", TODAY);
    expect(short(made)).toEqual([
      ["2026-11-28", null],
      ["2026-12-28", null],
      ["2027-01-28", null],
    ]);
  });
  it("makes nothing twice, and nothing before the latest one", () => {
    expect(ensureBillPeriods(billWith({}), "2027-01-28", TODAY)).toEqual([]);
    expect(ensureBillPeriods(billWith({ firstDueOn: "2026-11-05" }), "2027-02-05", TODAY)).toEqual([]);
  });
  it("includes the 60th day and not the 61st", () => {
    const once = (firstDueOn: LocalDate) => billWith({ frequency: "once", firstDueOn });
    expect(ensureBillPeriods(once("2027-02-23"), null, TODAY)).toHaveLength(1);
    expect(ensureBillPeriods(once("2027-02-24"), null, TODAY)).toHaveLength(0);
  });
  it("stops when the bill has ended", () => {
    expect(short(ensureBillPeriods(billWith({ lastDueOn: "2026-12-28" }), "2026-11-28", TODAY))).toEqual([
      ["2026-12-28", 100_00],
    ]);
  });
});

describe("replanBillPeriods", () => {
  const before = billWith({});
  const periods = [period("2026-11-28"), period("2026-12-28"), period("2027-01-28")];
  const edit = (after: Bill, change: { periods?: BillPeriod[]; paid?: LocalDate[]; before?: Bill } = {}) => {
    const { save, remove } = replanBillPeriods({
      before: change.before ?? before,
      after,
      periods: change.periods ?? periods,
      paidPeriodIds: new Set(change.paid?.map((dueOn) => billPeriodId("b1", dueOn))),
      today: TODAY,
    });
    return { save: short(save), remove: short(remove) };
  };

  it("changes nothing when only the name is new", () => {
    expect(edit({ ...before, name: "Condo dues" })).toEqual({ save: [], remove: [] });
  });
  it("moves unpaid periods after today, and leaves the past one", () => {
    expect(edit(billWith({ firstDueOn: "2026-11-30" }))).toEqual({
      save: [
        ["2026-12-30", 100_00],
        ["2027-01-30", 100_00],
      ],
      remove: [
        ["2026-12-28", null],
        ["2027-01-28", null],
      ],
    });
  });
  it("keeps a paid and a part-paid period, whatever the new dates are", () => {
    const { remove } = edit(billWith({ firstDueOn: "2026-11-30" }), { paid: ["2026-12-28"] });
    expect(remove).toEqual([["2027-01-28", null]]);
    expect(edit(billWith({}, 150_00), { paid: ["2026-12-28"] }).save).toEqual([["2027-01-28", 150_00]]);
  });
  it("keeps a period that is due today", () => {
    const due = [period("2026-11-25"), period("2026-12-25"), period("2027-01-25")];
    const rule = billWith({ firstDueOn: "2026-11-25" });
    const { remove } = edit(billWith({ firstDueOn: "2026-11-27" }), { periods: due, before: rule });
    expect(remove).toEqual([["2027-01-25", null]]);
  });
  it("never adds a due date in the past", () => {
    const { save } = edit(billWith({ firstDueOn: "2026-10-05" }));
    expect(save.map(([dueOn]) => dueOn)).toEqual(["2027-01-05", "2027-02-05"]);
  });
  it("gives the new amount to coming periods, but not to one with an amount that somebody typed", () => {
    const typed = [period("2026-11-28"), period("2026-12-28", { amountCentavos: 123_45 }), period("2027-01-28")];
    expect(edit(billWith({}, 150_00), { periods: typed })).toEqual({ save: [["2027-01-28", 150_00]], remove: [] });
  });
  it("brings a removed period back when its date returns, with the amount that somebody typed", () => {
    const moved = billWith({ firstDueOn: "2026-11-30" });
    const now = [
      period("2026-11-28"),
      period("2026-12-28", { deletedAt: DELETED, amountCentavos: 123_45 }),
      period("2027-01-28", { deletedAt: DELETED, amountCentavos: null }),
      period("2026-12-30"),
      period("2027-01-30"),
    ];
    expect(edit(billWith({}, 150_00), { periods: now, before: moved }).save).toEqual([
      ["2026-12-28", 123_45],
      ["2027-01-28", 150_00],
    ]);
  });
  it("starts again when nothing has been due or paid yet, so a corrected first date may be in the past", () => {
    const once = billWith({ frequency: "once", firstDueOn: "2026-12-28" });
    const corrected = billWith({ frequency: "once", firstDueOn: "2026-12-20" });
    expect(edit(corrected, { periods: [period("2026-12-28")], before: once })).toEqual({
      save: [["2026-12-20", 100_00]],
      remove: [["2026-12-28", null]],
    });
  });
  it("leaves no gap when another phone has already made periods further ahead", () => {
    const ahead = [...periods, period("2027-02-28")];
    const { save } = edit(billWith({ firstDueOn: "2026-11-27" }), { periods: ahead });
    expect(save.map(([dueOn]) => dueOn)).toEqual(["2026-12-27", "2027-01-27", "2027-02-27"]);
  });
  it("changes from monthly to weekly", () => {
    const { save } = edit(billWith({ frequency: "weekly", firstDueOn: "2026-12-28", lastDueOn: "2027-01-12" }));
    expect(save.map(([dueOn]) => dueOn)).toEqual(["2027-01-04", "2027-01-11"]);
  });
});
