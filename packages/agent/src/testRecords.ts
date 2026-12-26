import type { Bill, BillPeriod, Budget, Expense, Payment, Receipt } from "@listbud/domain";
import type { AskCategory, AskRecords } from "./records";

/** A small invented household on 25 December 2026. The totals in the tests are worked out by hand from this. */
const synced = { householdId: "home", rev: 0, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };

const bill = (id: string, name: string, provider: string | null, categoryId: string): Bill => ({
  id,
  name,
  provider,
  categoryId: categoryId as Bill["categoryId"],
  defaultAmountCentavos: null,
  recurrence: { frequency: "monthly", firstDueOn: "2026-11-01", lastDueOn: null },
  reminderDays: [],
  accountLabel: "ending 4417",
  notes: "",
  ...synced,
});
const period = (billId: string, dueOn: string, amountCentavos: number | null): BillPeriod => ({
  id: `${billId}_${dueOn}`,
  billId,
  dueOn,
  amountCentavos,
  usage: null,
  ...synced,
});
const payment = (id: string, billPeriodId: string, amountCentavos: number, paidOn: string): Payment => ({
  id,
  billPeriodId,
  amountCentavos,
  paidOn,
  method: "gcash",
  paidBy: "someone",
  reference: "9000123456",
  note: "",
  ...synced,
});
const expense = (
  id: string,
  merchant: string,
  categoryId: string,
  amountCentavos: number,
  spentOn: string,
): Expense => ({
  id,
  merchant,
  categoryId: categoryId as Expense["categoryId"],
  amountCentavos,
  spentOn,
  method: "cash",
  paidBy: null,
  note: "",
  ...synced,
});
const receipt = (id: string, linkedTo: Receipt["linkedTo"]): Receipt => ({
  id,
  kind: "bill",
  linkedTo,
  mimeType: "image/jpeg",
  width: 100,
  height: 100,
  sizeBytes: 1000,
  capturedAt: "2026-11-20T00:00:00.000Z",
  uploadStatus: "local",
  remotePath: null,
  ...synced,
});
const budget = (id: string, categoryId: string | null, amountCentavos: number): Budget => ({
  id,
  categoryId: categoryId as Budget["categoryId"],
  fromMonth: "2026-11",
  amountCentavos,
  ...synced,
});
const category = (id: string, kind: AskCategory["kind"], name: string): AskCategory => ({ id, kind, name });

export const testRecords: AskRecords = {
  today: "2026-12-25",
  bills: [
    bill("light", "Kuryente sa bahay", "Meralco", "electricity"),
    bill("solar", "Solar panel", null, "electricity"),
    bill("net", "PLDT Fibr", "PLDT", "internet"),
    bill("tubig", "Manila Water", null, "water"),
  ],
  periods: [
    period("light", "2026-11-28", 2561_90),
    period("light", "2026-12-28", 2450_75),
    period("solar", "2026-12-30", 900_00),
    period("net", "2026-12-20", 1699_00),
    period("tubig", "2026-12-31", null),
    period("tubig", "2027-01-31", null),
  ],
  payments: [
    payment("p1", "light_2026-11-28", 2561_90, "2026-11-27"),
    payment("p2", "solar_2026-12-30", 400_00, "2026-12-10"),
  ],
  expenses: [
    expense("e1", "Suki Supermarket", "groceries", 1200_25, "2026-12-03"),
    expense("e2", "", "groceries", 300_00, "2026-12-25"),
    expense("e3", "Apoy LPG", "cooking-gas", 950_00, "2026-11-15"),
    expense("e4", "Lumang tindahan", "deleted-category", 75_00, "2026-12-05"),
  ],
  budgets: [budget("b1", "groceries", 1400_00), budget("b2", "cooking-gas", 1000_00)],
  receipts: [
    receipt("r1", { entity: "payment", id: "p1" }),
    receipt("r2", { entity: "billPeriod", id: "light_2026-11-28" }),
    receipt("r3", null),
  ],
  categories: [
    category("electricity", "bill", "Electricity"),
    category("internet", "bill", "Internet"),
    category("water", "bill", "Water"),
    category("groceries", "expense", "Groceries"),
    category("cooking-gas", "expense", "Cooking gas"),
    category("other", "expense", "Other"),
    category("01JGX0000000000000000000ZZ", "expense", "Aso at pusa"),
  ],
};
