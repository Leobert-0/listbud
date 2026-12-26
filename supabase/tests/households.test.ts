import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { actAs, openTestDb } from "./openTestDb";
import { addPeople, HOME, OTHER_HOME, type Person, people } from "./people";

let db: PGlite;
beforeAll(async () => {
  db = await openTestDb();
}, 30_000);
beforeEach(() => addPeople(db));
afterEach(async () => {
  await db.exec("truncate auth.users cascade");
});

async function call(person: Person, fn: string, ...values: unknown[]): Promise<unknown> {
  const places = values.map((_, index) => `$${index + 1}`).join(", ");
  const { rows } = await actAs(db, people[person], (tx) =>
    tx.query<{ result: unknown }>(`select public.${fn}(${places}) as result`, values),
  );
  return rows[0]?.result;
}

async function roleOf(person: Person, home = HOME): Promise<string | undefined> {
  const sql = "select role from public.household_members where household_id = $1 and user_id = $2";
  return (await db.query<{ role: string }>(sql, [home, people[person]])).rows[0]?.role;
}

const invite = async () => String(await call("owner", "create_invite", HOME));

describe("create_household", () => {
  it("makes the caller the owner, and may be sent twice", async () => {
    await call("newcomer", "create_household", "new-home", "Santos", "Ana");
    await call("newcomer", "create_household", "new-home", "Santos", "Ana");
    expect(await roleOf("newcomer", "new-home")).toBe("owner");
  });
  it("refuses an ID that somebody else has", async () => {
    await expect(call("stranger", "create_household", HOME, "Mine", "Me")).rejects.toThrow("taken");
    expect(await roleOf("stranger")).toBeUndefined();
  });
  it("does not let the person who made it back in after they left", async () => {
    await call("owner", "set_member_role", HOME, people.member, "owner");
    await call("member", "remove_member", HOME, people.owner);
    await expect(call("owner", "create_household", HOME, "Reyes", "Liza")).rejects.toThrow("taken");
    expect(await roleOf("owner")).toBeUndefined();
  });
  it("needs an account, a name and a display name", async () => {
    await expect(call("nobody", "create_household", "x", "x", "x")).rejects.toThrow("permission denied");
    await expect(call("newcomer", "create_household", "x", "", "x")).rejects.toThrow("violates");
    await expect(call("newcomer", "create_household", "x", "x", "")).rejects.toThrow("violates");
    expect((await db.query("select 1 from public.households where id = 'x'")).rows).toEqual([]);
  });
});

describe("an invite code", () => {
  it("is made by an owner only, and looks like the app expects", async () => {
    expect(await invite()).toMatch(/^[A-Z0-9]{10}$/);
    for (const person of ["member", "viewer", "stranger", "newcomer"] as const) {
      await expect(call(person, "create_invite", HOME), person).rejects.toThrow("Only the owner");
    }
    await expect(call("nobody", "create_invite", HOME)).rejects.toThrow("permission denied");
  });
  it("makes one person a member, once, also when it is typed in small letters", async () => {
    const code = await invite();
    expect(await call("newcomer", "join_household", code.toLowerCase(), "Ana")).toBe(HOME);
    expect(await roleOf("newcomer")).toBe("member");
    expect(await call("newcomer", "join_household", code, "Ana")).toBe(HOME); // the reply was lost
    await expect(call("stranger", "join_household", code, "Me")).rejects.toThrow("not valid");
    await expect(call("nobody", "join_household", code, "Me")).rejects.toThrow("permission denied");
  });
  it("stops after 7 days", async () => {
    const code = await invite();
    const left = "select extract(epoch from expires_at - now()) / 86400 as days from public.household_invites";
    expect(Number((await db.query<{ days: string }>(left)).rows[0]?.days)).toBeCloseTo(7, 1);
    await db.exec("update public.household_invites set expires_at = now() - interval '1 second'");
    await expect(call("newcomer", "join_household", code, "Ana")).rejects.toThrow("not valid");
  });
  it("is not used up by somebody who is in already, and does not change their role", async () => {
    const code = await invite();
    expect(await call("viewer", "join_household", code, "Nena")).toBe(HOME);
    expect(await roleOf("viewer")).toBe("viewer");
    expect(await call("newcomer", "join_household", code, "Ana")).toBe(HOME);
  });
  it("does not let a removed person back in", async () => {
    const [used, known] = [await invite(), await invite()];
    await call("newcomer", "join_household", used, "Ana");
    await call("owner", "remove_member", HOME, people.newcomer);
    for (const code of [used, known]) {
      await expect(call("newcomer", "join_household", code, "Ana")).rejects.toThrow("not valid");
    }
    expect(await roleOf("newcomer")).toBeUndefined();
  });
});

describe("set_member_role", () => {
  it("is for owners only, and in their own household", async () => {
    await call("owner", "set_member_role", HOME, people.viewer, "member");
    expect(await roleOf("viewer")).toBe("member");
    for (const person of ["member", "stranger", "newcomer"] as const) {
      await expect(call(person, "set_member_role", HOME, people.member, "owner"), person).rejects.toThrow("Only the");
    }
    await expect(call("owner", "set_member_role", OTHER_HOME, people.stranger, "viewer")).rejects.toThrow("Only the");
  });
  it("leaves an open code alone, unless an owner loses the role", async () => {
    const code = await invite();
    await call("owner", "set_member_role", HOME, people.viewer, "member");
    await call("owner", "set_member_role", HOME, people.viewer, "owner");
    expect(await call("newcomer", "join_household", code, "Ana")).toBe(HOME);
    const second = await invite();
    await call("owner", "set_member_role", HOME, people.viewer, "member");
    await expect(call("stranger", "join_household", second, "Me")).rejects.toThrow("not valid");
  });
  it("keeps one owner", async () => {
    await expect(call("owner", "set_member_role", HOME, people.owner, "member")).rejects.toThrow("needs an owner");
    await call("owner", "set_member_role", HOME, people.member, "owner");
    await call("owner", "set_member_role", HOME, people.owner, "member");
    expect([await roleOf("owner"), await roleOf("member")]).toEqual(["member", "owner"]);
  });
  it("refuses an unknown role and an unknown person", async () => {
    await expect(call("owner", "set_member_role", HOME, people.member, "king")).rejects.toThrow("violates");
    await expect(call("owner", "set_member_role", HOME, people.newcomer, "member")).rejects.toThrow("not in the");
  });
});

describe("remove_member", () => {
  it("lets an owner remove somebody, who then sees nothing", async () => {
    await call("owner", "remove_member", HOME, people.member);
    const { rows } = await actAs(db, people.member, (tx) => tx.query("select * from public.households"));
    expect(rows).toEqual([]);
  });
  it("lets anybody leave, also twice", async () => {
    await call("viewer", "remove_member", HOME, people.viewer);
    await call("viewer", "remove_member", HOME, people.viewer);
    expect(await roleOf("viewer")).toBeUndefined();
  });
  it("lets nobody else remove people, and keeps one owner", async () => {
    for (const person of ["member", "viewer", "stranger"] as const) {
      await expect(call(person, "remove_member", HOME, people.owner), person).rejects.toThrow("Only the owner");
    }
    await expect(call("owner", "remove_member", HOME, people.owner)).rejects.toThrow("needs an owner");
  });
});

it("counts 100 questions a day for each person", async () => {
  const day = "(now() at time zone 'Asia/Manila')::date";
  await db.query(`insert into public.ask_usage values ($1, ${day}, 99), ($1, ${day} - 1, 100)`, [people.member]);
  expect(await call("member", "use_ask_quota")).toBe(true);
  expect(await call("member", "use_ask_quota")).toBe(false);
  expect(await call("owner", "use_ask_quota")).toBe(true);
  await expect(call("nobody", "use_ask_quota")).rejects.toThrow("permission denied");
});
