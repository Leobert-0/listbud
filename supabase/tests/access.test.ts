import type { PGlite } from "@electric-sql/pglite";
import { syncedTables } from "@listbud/sync";
import { beforeAll, describe, expect, it } from "vitest";
import { actAs, insertRow, openTestDb } from "./openTestDb";
import { addPeople, HOME, OTHER_HOME, type Person, people } from "./people";

type Row = Record<string, unknown>;

const bill = { name: "Water", category_id: "water", frequency: "monthly", first_due_on: "2026-12-28" };
const receipt = { kind: "purchase", mime_type: "image/jpeg", size_bytes: 5, captured_at: "2026-12-25T00:00:00Z" };

/** For each table a valid row, made different by a number, and a change that anybody who may edit can make. */
const samples: Record<string, { row: (home: string, n: number) => Row; change: string }> = {
  bills: { row: (home, n) => ({ id: `${home}-bill-${n}`, ...bill }), change: "notes = 'x'" },
  bill_periods: {
    row: (home, n) => ({ id: `${home}-bill-1_2027-01-0${n}`, bill_id: `${home}-bill-1`, due_on: `2027-01-0${n}` }),
    change: "amount_centavos = 5",
  },
  payments: {
    row: (home, n) => ({
      id: `${home}-payment-${n}`,
      bill_period_id: `${home}-bill-1_2027-01-01`,
      amount_centavos: 5,
      paid_on: "2027-01-01",
    }),
    change: "note = 'x'",
  },
  expenses: {
    row: (home, n) => ({
      id: `${home}-expense-${n}`,
      category_id: "other",
      amount_centavos: 5,
      spent_on: "2027-01-01",
    }),
    change: "note = 'x'",
  },
  receipts: { row: (home, n) => ({ id: `${home}-receipt-${n}`, ...receipt }), change: "width = 5" },
  custom_categories: {
    row: (home, n) => ({ id: `${home}-category-${n}`, name: "Pets", kind: "expense", icon: "paw-print" }),
    change: "hidden = true",
  },
  category_preferences: {
    row: (home, n) => ({ id: `${home}_category-${n}`, built_in_id: `category-${n}` }),
    change: "hidden = true",
  },
  budgets: {
    row: (home, n) => ({ id: `${home}-budget-${n}`, from_month: "2027-01", amount_centavos: 5 }),
    change: "amount_centavos = 6",
  },
};
const tables = Object.keys(samples);
const everybody = Object.keys(people) as Person[];
/** No rights on these for the app, except reading the first two. Functions write them. */
const CLOSED = ["households", "household_members", "household_invites", "ask_usage"];

const REFUSED = /permission denied|violates row-level security/;

let db: PGlite;
beforeAll(async () => {
  db = await openTestDb();
  await addPeople(db);
  for (const home of [HOME, OTHER_HOME]) {
    for (const table of tables) await insertRow(db, table, { household_id: home, ...samples[table]?.row(home, 1) });
    await db.query("insert into public.household_invites (code, household_id, created_by) values ($1, $2, $3)", [
      home === HOME ? "AAAAAAAAAA" : "BBBBBBBBBB",
      home,
      people.owner,
    ]);
  }
  await db.query("insert into public.ask_usage (user_id, day, calls) values ($1, '2027-01-01', 3)", [people.owner]);
}, 30_000);

const mayAdd = (table: string, person: Person) => person === "owner" || (person === "member" && table !== "budgets");
const mayRead = (person: Person) => person === "owner" || person === "member" || person === "viewer";

/** Undone afterwards, so that no test depends on another. */
class Undo extends Error {}
async function attempt<Result>(person: Person, work: Parameters<typeof actAs<Result>>[2]): Promise<Result> {
  const kept: Result[] = [];
  await actAs(db, people[person], async (tx) => {
    kept.push(await work(tx));
    throw new Undo();
  }).catch((error: unknown) => {
    if (!(error instanceof Undo)) throw error;
  });
  return kept[0] as Result;
}

describe.each(tables)("%s", (table) => {
  const { row, change } = samples[table] as (typeof samples)[string];

  it.each(everybody)("read by the %s", async (person) => {
    const reading = attempt(person, (tx) => tx.query<{ household_id: string }>(`select * from public.${table}`));
    if (person === "nobody") return expect(reading).rejects.toThrow(REFUSED);
    const homes = (await reading).rows.map(({ household_id }) => household_id);
    expect(homes).toEqual(mayRead(person) ? [HOME] : person === "stranger" ? [OTHER_HOME] : []);
  });

  it.each(everybody)("added to by the %s", async (person) => {
    const adding = attempt(person, (tx) => insertRow(tx, table, { household_id: HOME, ...row(HOME, 2) }));
    if (mayAdd(table, person)) expect((await adding).affectedRows).toBe(1);
    else await expect(adding).rejects.toThrow(REFUSED);
  });

  it.each(everybody)("changed by the %s", async (person) => {
    const changing = attempt(person, (tx) =>
      tx.query(`update public.${table} set ${change}, deleted_at = now() where household_id = '${HOME}'`),
    );
    if (person === "nobody") return expect(changing).rejects.toThrow(REFUSED);
    expect((await changing).affectedRows).toBe(mayAdd(table, person) ? 1 : 0);
  });

  it.each(everybody)("not erased by the %s", async (person) => {
    await expect(attempt(person, (tx) => tx.query(`delete from public.${table}`))).rejects.toThrow(REFUSED);
    await expect(attempt(person, (tx) => tx.query(`truncate public.${table} cascade`))).rejects.toThrow(REFUSED);
  });

  it("never moved to another household, even by its owner", async () => {
    const { rows } = await attempt("owner", (tx) =>
      tx.query(`update public.${table} set household_id = '${OTHER_HOME}' returning household_id`),
    );
    expect(rows).toEqual([{ household_id: HOME }]);
  });
});

describe("households and their members", () => {
  it.each(everybody)("read by the %s", async (person) => {
    const count = (table: string) => attempt(person, (tx) => tx.query(`select * from public.${table}`));
    if (person === "nobody") {
      await expect(count("households")).rejects.toThrow(REFUSED);
      return expect(count("household_members")).rejects.toThrow(REFUSED);
    }
    const [homes, members] = mayRead(person) ? [1, 3] : person === "stranger" ? [1, 1] : [0, 0];
    expect((await count("households")).rows).toHaveLength(homes);
    expect((await count("household_members")).rows).toHaveLength(members);
  });
});

describe("invite codes and the count of questions", () => {
  it.each(everybody)("are not read by the %s", async (person) => {
    for (const table of ["household_invites", "ask_usage"]) {
      await expect(attempt(person, (tx) => tx.query(`select * from public.${table}`))).rejects.toThrow(REFUSED);
    }
  });
});

it.each(everybody)("the %s cannot write to a table that only functions write", async (person) => {
  for (const sql of [
    `insert into public.households (id, name, created_by) values ('x', 'x', '${people.owner}')`,
    "update public.households set name = 'x'",
    "delete from public.households",
    `insert into public.household_members values ('${HOME}', '${people.newcomer}', 'x', 'owner')`,
    "update public.household_members set role = 'owner'",
    "delete from public.household_members",
    `insert into public.household_invites (code, household_id, created_by) values ('CCCCCCCCCC', '${HOME}', '${people.owner}')`,
    "update public.household_invites set used_by = null",
    "delete from public.household_invites",
    "update public.ask_usage set calls = 0",
    "delete from public.ask_usage",
  ]) {
    await expect(
      attempt(person, (tx) => tx.query(sql)),
      sql,
    ).rejects.toThrow(REFUSED);
  }
});

describe("the whole schema", () => {
  const names = async (sql: string) => (await db.query<{ name: string }>(sql)).rows.map(({ name }) => name);

  it("has Row Level Security on every table", async () => {
    const without = `select relname as name from pg_class
      where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity`;
    expect(await names(without)).toEqual([]);
    // And this test does notice a table without it.
    await db.exec("create table public.forgotten (id text)");
    expect(await names(without)).toEqual(["forgotten"]);
    await db.exec("drop table public.forgotten");
  });

  it("has no table that these tests do not know, and no view", async () => {
    const found = await names("select table_name as name from information_schema.tables where table_schema = 'public'");
    expect(found.sort()).toEqual([...tables, ...CLOSED].sort());
    expect(tables.sort()).toEqual(
      Object.values(syncedTables)
        .map(({ table }) => table)
        .sort(),
    );
  });

  it("gives nothing to somebody who is not signed in", async () => {
    expect(
      await names(
        "select table_name as name from information_schema.role_table_grants where grantee in ('anon', 'PUBLIC') and table_schema = 'public'",
      ),
    ).toEqual([]);
    expect(
      await names(
        "select proname as name from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and prorettype <> 'trigger'::regtype and has_function_privilege('anon', oid, 'execute')",
      ),
    ).toEqual([]);
  });

  it("has a fixed search path in every function", async () => {
    expect(
      await names(
        "select proname as name from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and not coalesce(proconfig, '{}') @> array['search_path=\"\"']",
      ),
    ).toEqual([]);
  });
});
