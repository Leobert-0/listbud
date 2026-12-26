import type { PGlite } from "@electric-sql/pglite";
import type { SyncedEntity } from "@listbud/data";
import { createSampleHousehold } from "@listbud/mocks";
import { columnsOf, syncedTables, toRow } from "@listbud/sync";
import { beforeAll, describe, expect, it } from "vitest";
import { insertRow, openTestDb } from "./openTestDb";

const OWNER = "00000000-0000-4000-8000-000000000001";
const entities = Object.keys(syncedTables) as SyncedEntity[];
const sample = createSampleHousehold({ seed: 1, today: "2026-12-25" });
const homeId = sample.household.id;

let db: PGlite;
beforeAll(async () => {
  db = await openTestDb();
  await db.query("insert into auth.users (id) values ($1)", [OWNER]);
  for (const id of [homeId, "other-home"]) {
    await db.query("insert into public.households (id, name, created_by) values ($1, 'Reyes', $2)", [id, OWNER]);
  }
}, 30_000);

const list = async (sql: string, ...values: unknown[]) =>
  (await db.query<{ name: string }>(sql, values)).rows.map(({ name }) => name);

describe.each(entities)("the table of %s", (entity) => {
  const { table } = syncedTables[entity];

  it("has the columns of the record in the app, and one for the change that was sent last", async () => {
    const columns = await list(
      "select column_name as name from information_schema.columns where table_schema = 'public' and table_name = $1",
      table,
    );
    expect(columns.sort()).toEqual([...new Set(["id", ...columnsOf(entity), "last_mutation_id"])].sort());
  });

  it("has an index for fetching changes, and the trigger that counts them", async () => {
    const [index] = await list("select indexdef as name from pg_indexes where indexname = $1", `${table}_pull_idx`);
    expect(index).toMatch(/\(household_id, updated_at, id\)$/);
    expect(
      await list(
        "select tgname as name from pg_trigger where tgrelid = $1::regclass and not tgisinternal",
        `public.${table}`,
      ),
    ).toEqual([`${table}_stamp`]);
  });
});

it("stores money as whole centavos and calendar dates without a time", async () => {
  const types = await db.query<{ name: string; type: string }>(
    "select column_name as name, data_type as type from information_schema.columns where table_schema = 'public'",
  );
  const typesOf = (ending: string) =>
    new Set(types.rows.filter(({ name }) => name.endsWith(ending)).map(({ type }) => type));
  expect(typesOf("_centavos")).toEqual(new Set(["bigint"]));
  expect(typesOf("_on")).toEqual(new Set(["date"]));
  expect(typesOf("_at")).toEqual(new Set(["timestamp with time zone"]));
});

it("takes every record of the sample household", async () => {
  const synced = { householdId: homeId, rev: 0, updatedAt: "2026-12-25T00:00:00.000Z", deletedAt: null };
  const records: Record<SyncedEntity, readonly object[]> = {
    ...sample,
    // The sample household has none of these two.
    customCategories: [
      { id: "01KDA0000000000000000000AA", name: "Pets", kind: "expense", icon: "paw-print", hidden: false, ...synced },
    ],
    categoryPreferences: [{ builtInId: "rent", hidden: true, renamedTo: null, ...synced }],
  };
  for (const entity of entities) {
    for (const record of records[entity]) {
      const row = toRow(entity, record);
      // The people of the sample have no account.
      if ("paid_by" in row) row.paid_by = null;
      await insertRow(db, syncedTables[entity].table, row);
    }
    const { rows } = await db.query(`select 1 from public.${syncedTables[entity].table}`);
    expect(rows, entity).toHaveLength(records[entity].length);
  }
});

describe("a row", () => {
  const expense = {
    id: "e1",
    household_id: homeId,
    category_id: "groceries",
    amount_centavos: 100,
    spent_on: "2026-12-25",
  };
  const bill = {
    id: "b1",
    household_id: homeId,
    name: "Water",
    category_id: "water",
    frequency: "monthly",
    first_due_on: "2026-12-28",
  };
  const read = async (id: string) =>
    (await db.query<Record<string, unknown>>("select * from public.expenses where id = $1", [id])).rows[0];

  it("gets its number and its time from the server, and stays in its household", async () => {
    await insertRow(db, "expenses", { ...expense, rev: 50, updated_at: "2001-01-01" });
    const first = await read("e1");
    expect(first).toMatchObject({ rev: 1, method: "cash", merchant: "", deleted_at: null });
    await db.query(
      "update public.expenses set rev = 9, updated_at = '2001-01-01', household_id = 'other-home', note = 'x'",
    );
    const second = await read("e1");
    expect(second).toMatchObject({ rev: 2, household_id: homeId, note: "x" });
    expect(Number(second?.updated_at)).toBeGreaterThan(Number(first?.updated_at));
    expect(Number(first?.updated_at)).toBeGreaterThan(Date.parse("2020-01-01"));
  });

  it.each<[why: string, table: string, row: Record<string, unknown>]>([
    ["an amount of nothing", "expenses", { ...expense, id: "x", amount_centavos: 0 }],
    ["an unknown way to pay", "expenses", { ...expense, id: "x", method: "cheque" }],
    ["a bill without a name", "bills", { ...bill, id: "x", name: "" }],
    ["a reminder 31 days before", "bills", { ...bill, id: "x", reminder_days: [3, 31] }],
    [
      "an ID that is not from the bill and the date",
      "bill_periods",
      { id: "b1_2026-12-29", household_id: homeId, bill_id: "b1", due_on: "2026-12-28" },
    ],
    [
      "a usage without its unit",
      "bill_periods",
      { id: "b1_2026-12-28", household_id: homeId, bill_id: "b1", due_on: "2026-12-28", usage_quantity: 5 },
    ],
    [
      "a due date for a bill of another household",
      "bill_periods",
      { id: "b1_2026-12-28", household_id: "other-home", bill_id: "b1", due_on: "2026-12-28" },
    ],
    [
      "a receipt with half a link",
      "receipts",
      {
        id: "x",
        household_id: homeId,
        kind: "bill",
        linked_id: "b1",
        mime_type: "image/jpeg",
        size_bytes: 5,
        captured_at: "2026-12-25",
      },
    ],
    [
      "a photo in the folder of another household",
      "receipts",
      {
        id: "x",
        household_id: homeId,
        kind: "bill",
        mime_type: "image/jpeg",
        size_bytes: 5,
        captured_at: "2026-12-25",
        remote_path: "other-home/2026/x.jpg",
      },
    ],
    [
      "a month that does not exist",
      "budgets",
      { id: "x", household_id: homeId, from_month: "2026-13", amount_centavos: 5 },
    ],
  ])("cannot be %s", async (_, table, row) => {
    await db.query(
      "insert into public.bills (id, household_id, name, category_id, frequency, first_due_on) values ('b1', $1, 'Water', 'water', 'monthly', '2026-12-28') on conflict do nothing",
      [homeId],
    );
    await expect(insertRow(db, table, row)).rejects.toThrow(/violates/);
  });
});
