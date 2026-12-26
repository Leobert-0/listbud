import type { Member } from "@listbud/domain";
import type { ListBudDb } from "../db";
import { notFound } from "../validate";
import { dataOf } from "./attempt";

const KEY = "currentHouseholdId";
const USER_KEY = "currentUserId";
const RESTORED_KEY = "restoredFromBackup";
/** When a sync run last got to its end. */
export const FINISHED_KEY = "lastSyncAt";
/** The server said that this account is not in the household any more, and the person has not read it yet. */
export const REMOVED_KEY = "removed";
/** How far the records of the server were read, for each kind. */
export const CURSOR_PREFIX = "cursor:";

export async function findHouseholdId(db: ListBudDb): Promise<string | undefined> {
  return (await db.syncState.get(KEY))?.value;
}

export async function requireHouseholdId(db: ListBudDb): Promise<string> {
  return (await findHouseholdId(db)) ?? dataOf(notFound("[data/local.household]"));
}

export async function setHouseholdId(db: ListBudDb, id: string): Promise<void> {
  await db.syncState.put({ key: KEY, value: id });
}

/** Which member uses this device. Known from the first sign-in on, and kept after signing out. */
export async function findUserId(db: ListBudDb): Promise<string | undefined> {
  return (await db.syncState.get(USER_KEY))?.value;
}

export async function setUserId(db: ListBudDb, id: string): Promise<void> {
  await db.syncState.put({ key: USER_KEY, value: id });
}

/** Nobody signed in yet: whoever set up the household. */
export const ownerOf = (members: readonly Member[]): Member | undefined => members.find(({ role }) => role === "owner");

/** The IDs in a backup can be on the server already, in a household that this person is not in. */
export async function markRestored(db: ListBudDb): Promise<void> {
  await db.syncState.put({ key: RESTORED_KEY, value: "yes" });
  await db.syncState.delete(USER_KEY);
}

export const wasRestored = async (db: ListBudDb): Promise<boolean> =>
  (await db.syncState.get(RESTORED_KEY)) !== undefined;

/** No household is open. What waits to be cleaned up stays in the list. */
export async function forgetHousehold(db: ListBudDb): Promise<void> {
  await db.syncState.bulkDelete([KEY, USER_KEY, RESTORED_KEY, FINISHED_KEY, REMOVED_KEY]);
  await db.syncState.where("key").startsWith(CURSOR_PREFIX).delete();
}
