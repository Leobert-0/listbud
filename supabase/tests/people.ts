import type { PGlite } from "@electric-sql/pglite";

const person = (number: number) => `00000000-0000-4000-8000-00000000000${number}`;

export const people = {
  owner: person(1),
  member: person(2),
  viewer: person(3),
  /** Signed in, with a household of their own. */
  stranger: person(4),
  /** Signed in, with no household. */
  newcomer: person(5),
  /** Not signed in. */
  nobody: null,
} as const;
export type Person = keyof typeof people;

export const HOME = "home";
export const OTHER_HOME = "other-home";

/** Two households, written past the access rules. */
export async function addPeople(db: PGlite): Promise<void> {
  const { nobody: _, ...accounts } = people;
  for (const id of Object.values(accounts)) await db.query("insert into auth.users (id) values ($1)", [id]);
  for (const [id, creator] of [
    [HOME, people.owner],
    [OTHER_HOME, people.stranger],
  ]) {
    await db.query("insert into public.households (id, name, created_by) values ($1, 'Reyes', $2)", [id, creator]);
  }
  for (const [household, user, role] of [
    [HOME, people.owner, "owner"],
    [HOME, people.member, "member"],
    [HOME, people.viewer, "viewer"],
    [OTHER_HOME, people.stranger, "owner"],
  ]) {
    await db.query(
      "insert into public.household_members (household_id, user_id, display_name, role) values ($1, $2, $3, $3)",
      [household, user, role],
    );
  }
}
