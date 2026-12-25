import type { ListBudDb } from "../db";
import { notFound } from "../validate";
import { dataOf } from "./attempt";

const KEY = "currentHouseholdId";

export async function findHouseholdId(db: ListBudDb): Promise<string | undefined> {
  return (await db.syncState.get(KEY))?.value;
}

export async function requireHouseholdId(db: ListBudDb): Promise<string> {
  return (await findHouseholdId(db)) ?? dataOf(notFound("[data/local.household]"));
}

export async function setHouseholdId(db: ListBudDb, id: string): Promise<void> {
  await db.syncState.put({ key: KEY, value: id });
}
