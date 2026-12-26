import "fake-indexeddb/auto";
import { type AnyRecord, SYNC_ORDER } from "@listbud/data";
import type { Result } from "@listbud/domain";
import { fromRow, syncedTables } from "@listbud/sync";
import { beforeAll, describe, expect, it } from "vitest";
import { createFakeProject, type FakeProject } from "./fakeProject";
import { openFamily, rice, TODAY, water } from "./family";
import { dataOf, type Phone } from "./openPhone";

const EDITS = 500;
let project: FakeProject;
beforeAll(async () => {
  project = await createFakeProject();
}, 30_000);

/** Numbers that look random and are the same in every run, so that a failure can be repeated. */
function dice(seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  return {
    below: (share: number) => next() < share,
    pick: <T>(items: readonly T[]): T | undefined => items[Math.floor(next() * items.length)],
    amount: () => 1 + Math.floor(next() * 1_000_00),
  };
}

/** One thing that a person does in the app. */
async function edit({ records }: Phone, { below, pick, amount }: ReturnType<typeof dice>, step: number): Promise<void> {
  const note = `step ${step}`;
  const expense = pick(dataOf(await records.expenses.list({})));
  const bill = pick(dataOf(await records.bills.list()));
  const period = pick(dataOf(await records.billPeriods.listByDueDate()));
  const payment = pick(dataOf(await records.payments.list()));
  const work = pick<() => Promise<Result<unknown>> | null>([
    () => records.expenses.save({ ...rice, amountCentavos: amount(), note }),
    () => (expense ? records.expenses.save({ ...expense, amountCentavos: amount(), note }) : null),
    () => (expense ? records.expenses.save({ ...expense, note }) : null),
    () => (expense && below(0.5) ? records.expenses.remove(expense.id) : null),
    () => (below(0.3) ? records.bills.save({ ...water, name: `Bill ${step}` }, TODAY) : null),
    () => (bill ? records.bills.save({ ...bill, notes: note }, TODAY) : null),
    () => (bill && below(0.2) ? records.bills.remove(bill.id) : null),
    () => (period ? records.billPeriods.setAmount(period.id, { amountCentavos: amount(), usage: null }) : null),
    () =>
      period
        ? records.payments.record({
            billPeriodId: period.id,
            amountCentavos: amount(),
            paidOn: TODAY,
            method: "cash",
            paidBy: null,
            reference: "",
            note,
          })
        : null,
    () => (payment ? records.payments.remove(payment.id) : null),
  ]);
  const result = await work?.();
  if (result) dataOf(result);
  // Both phones make the coming due dates by themselves.
  if (step % 50 === 0) dataOf(await records.bills.ensurePeriods(TODAY));
}

/** The phone that sent a record keeps its own time, and the server has another one. The app does not use either. */
const withoutTime = (records: AnyRecord[]) => records.map((record) => ({ ...record, updatedAt: "" }));

/** Every record, also the deleted ones. */
async function everythingOn(phone: Phone): Promise<Record<string, AnyRecord[]>> {
  const all: Record<string, AnyRecord[]> = {};
  for (const entity of SYNC_ORDER) all[entity] = withoutTime(await phone.db.table<AnyRecord>(entity).toArray());
  return all;
}
async function everythingOnline(householdId: string): Promise<Record<string, AnyRecord[]>> {
  const all: Record<string, AnyRecord[]> = {};
  for (const entity of SYNC_ORDER) {
    const { table } = syncedTables[entity];
    const { rows } = await project.db.query<{ row: Record<string, unknown> }>(
      `select to_json(t) as row from public.${table} t where household_id = $1 order by id collate "C"`,
      [householdId],
    );
    all[entity] = withoutTime(rows.map(({ row }) => fromRow(entity, row)));
  }
  return all;
}

describe("two phones and the server", () => {
  it.each([1, 2, 3])(
    `are the same after ${EDITS} random edits with a bad connection (%i)`,
    async (seed) => {
      const random = dice(seed);
      const phones = Object.values(await openFamily(project));
      let refused = 0;
      let lost = 0;
      for (const phone of phones) {
        phone.network.lost = () => {
          if (!random.below(0.2)) return null;
          lost += 1;
          return random.below(0.5) ? "request" : "reply";
        };
      }
      for (let step = 1; step <= EDITS; step += 1) {
        const phone = random.pick(phones);
        if (!phone) continue;
        await edit(phone, random, step);
        if (!random.below(0.15)) continue;
        // A lost request stops the run. The next one goes on.
        try {
          refused += (await phone.push()).failed;
          await phone.pull();
        } catch (cause) {
          expect(String(cause)).toMatch(/fetch failed/);
        }
      }
      expect(lost).toBeGreaterThan(10);

      for (const phone of phones) phone.network.lost = () => null;
      for (const phone of [...phones, ...phones]) {
        refused += (await phone.push()).failed;
        await phone.pull();
      }
      expect(refused).toBe(0);
      const [liza, marco] = phones;
      if (!liza || !marco) throw new Error("no phones");
      const household = dataOf(await liza.records.households.current());
      const online = await everythingOnline(household?.id ?? "");
      expect(await liza.db.outbox.count()).toBe(0);
      expect(await marco.db.outbox.count()).toBe(0);
      expect(await everythingOn(liza)).toEqual(online);
      expect(await everythingOn(marco)).toEqual(online);
      expect(online.expenses?.length).toBeGreaterThan(20);
    },
    60_000,
  );
});
