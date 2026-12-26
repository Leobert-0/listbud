import type { ListBudDb } from "../db";
import { attempt, dataOf } from "../local/attempt";
import { findHouseholdId, findUserId, setHouseholdId } from "../local/currentHousehold";
import type { HouseholdRepository, MemberRepository } from "../repositories";
import { newHousehold } from "./newHousehold";

export function createLocalHouseholds(db: ListBudDb): HouseholdRepository {
  return {
    current: () =>
      attempt("[data/households.current]", async () => {
        const id = await findHouseholdId(db);
        return id === undefined ? null : ((await db.households.get(id)) ?? null);
      }),
    /** Without an outbox entry: at the first sign-in, create_household tells the server about it. */
    create: (input) =>
      attempt("[data/households.create]", async () => {
        const { household, owner } = dataOf(newHousehold(input, "[data/households.create]"));
        await db.transaction("rw", [db.households, db.members, db.syncState], async () => {
          await db.households.add(household);
          await db.members.add(owner);
          await setHouseholdId(db, household.id);
        });
        return household;
      }),
  };
}

export function createLocalMembers(db: ListBudDb): MemberRepository {
  return {
    list: () =>
      attempt("[data/members.list]", async () => {
        const householdId = await findHouseholdId(db);
        return householdId === undefined ? [] : db.members.where({ householdId }).sortBy("joinedAt");
      }),
    currentUserId: () => attempt("[data/members.currentUserId]", async () => (await findUserId(db)) ?? null),
  };
}
