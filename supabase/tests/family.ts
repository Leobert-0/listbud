import type { Repositories } from "@listbud/data";
import type { BillInput, ExpenseInput } from "@listbud/domain";
import type { FakeProject } from "./fakeProject";
import { dataOf, openPhone, type Phone } from "./openPhone";

export const TODAY = "2026-12-25";
export const water: BillInput = {
  name: "Water",
  provider: null,
  categoryId: "water",
  defaultAmountCentavos: null,
  recurrence: { frequency: "monthly", firstDueOn: "2026-12-28", lastDueOn: null },
  reminderDays: [3],
  accountLabel: null,
  notes: "",
};
export const rice: ExpenseInput = {
  amountCentavos: 100_00,
  categoryId: "groceries",
  spentOn: TODAY,
  merchant: "",
  method: "cash",
  paidBy: null,
  note: "",
};

let families = 0;

export async function inviteFrom(owner: Phone): Promise<string> {
  const household = dataOf(await owner.records.households.current());
  if (!household) throw new Error("An invitation needs a household");
  const { data, error } = await owner.supabase.rpc("create_invite", { p_household_id: household.id });
  if (error) throw error;
  return data;
}

/** Two phones of one household, each with its own account. */
export async function openFamily(project: FakeProject): Promise<{ liza: Phone; marco: Phone }> {
  families += 1;
  const [liza, marco] = [openPhone(project), openPhone(project)];
  dataOf(await liza.records.households.create({ name: "Reyes", displayName: "Liza" }));
  dataOf(await liza.account.createAccount({ email: `liza${families}@example.com`, password: "long-enough" }));
  dataOf(await liza.connection.putOnline());
  dataOf(await marco.account.createAccount({ email: `marco${families}@example.com`, password: "long-enough" }));
  dataOf(await marco.connection.join({ code: await inviteFrom(liza), displayName: "Marco" }));
  return { liza, marco };
}

/** The same, for the records of a phone that is not connected yet. */
export const firstExpense = async (records: Repositories) => dataOf(await records.expenses.list({}))[0];
