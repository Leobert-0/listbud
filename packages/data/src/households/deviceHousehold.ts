import { type BackupRecords, type Household, type Member, newId, type Result } from "@listbud/domain";
import { addNewRecords, clearHousehold, readRecords } from "../backups/householdRecords";
import type { ListBudDb } from "../db";
import { attempt, dataOf } from "../local/attempt";
import {
  findHouseholdId,
  findUserId,
  forgetHousehold,
  ownerOf,
  REMOVED_KEY,
  setHouseholdId,
  setUserId,
  wasRestored,
} from "../local/currentHousehold";
import { createLocalTables } from "../local/localTables";
import { forgetAnnounced, noteAnnounced } from "../receipts/announced";
import { notFound } from "../validate";
import { movedRecords, payerAfter } from "./movedRecords";

/** A household of an account, as the server has it. */
export type OnlineHousehold = { household: Household; members: Member[] };

/** Copies the photo of a receipt that gets another ID. */
export type CopyPhoto = (from: string, to: string) => Promise<void>;

/** What signing in does to the household on this device. Every change happens completely or not at all. */
export type DeviceHousehold = {
  /** Null on a new device. `me` is the person who uses it. */
  current(): Promise<Result<{ household: Household; me: Member | undefined } | null>>;
  /**
   * The server knows this household. Takes over its members, and the first time the account takes the place of `me`.
   * True when something is different now.
   */
  keep(online: OnlineHousehold, userId: string): Promise<Result<boolean>>;
  /** Somebody else has these IDs on the server. Makes new ones and returns the new household. */
  renewIds(copyPhoto: CopyPhoto): Promise<Result<Household>>;
  /** Moves the records to another household and opens it. Budgets and changed categories stay behind. */
  moveInto(online: OnlineHousehold, userId: string, copyPhoto: CopyPhoto): Promise<Result<void>>;
  /** Opens another household. What was on this device is gone. */
  replaceWith(online: OnlineHousehold, userId: string): Promise<Result<void>>;
  /** This account is not in the household any more. The records stay until the person has read it. */
  noteRemoval(): Promise<Result<void>>;
  /** Back to a new device. */
  clear(): Promise<Result<void>>;
};

export function createDeviceHousehold(db: ListBudDb): DeviceHousehold {
  const tables = createLocalTables(db);

  async function read() {
    const id = await findHouseholdId(db);
    const household = id === undefined ? undefined : await db.households.get(id);
    if (!household) return null;
    const members = await db.members.where({ householdId: household.id }).toArray();
    const userId = await findUserId(db);
    return { household, me: members.find((member) => member.userId === userId) ?? ownerOf(members) };
  }
  const requireCurrent = async () => (await read()) ?? dataOf(notFound("[data/deviceHousehold]"));

  async function open({ household, members }: OnlineHousehold, userId: string) {
    await db.households.put(household);
    await db.members.where({ householdId: household.id }).delete();
    await db.members.bulkPut(members);
    await setHouseholdId(db, household.id);
    await setUserId(db, userId);
  }

  async function clearCurrent() {
    const id = await findHouseholdId(db);
    if (id !== undefined) {
      // The photos go at the next start, unless a receipt with the same ID comes back.
      const ids = await db.receipts.where({ householdId: id }).primaryKeys();
      for (const receiptId of ids) await noteAnnounced(db, receiptId, new Date(0));
      await clearHousehold(db, id);
    }
    await db.conflicts.clear();
    await db.conversations.clear();
    await forgetHousehold(db);
  }

  async function add(records: BackupRecords) {
    await addNewRecords(db, records);
    for (const { id } of records.receipts) await forgetAnnounced(db, id);
  }

  return {
    current: () => attempt("[data/deviceHousehold.current]", read),

    keep: (online, userId) =>
      attempt("[data/deviceHousehold.keep]", () =>
        db.transaction("rw", db.tables, async () => {
          const { household, me } = await requireCurrent();
          // Only a household that was never online has a person without an account. Later, somebody else of the
          // family can sign in on the same phone, and what the first one paid stays theirs.
          if (household.createdBy === null) {
            const person = { from: me?.userId, to: userId };
            const change = (row: { paidBy: string | null }) => {
              row.paidBy = payerAfter(row.paidBy, person);
            };
            await db.payments.filter(({ householdId }) => householdId === household.id).modify(change);
            await db.expenses.filter(({ householdId }) => householdId === household.id).modify(change);
          }
          const seen = async () => JSON.stringify([await read(), await db.members.toArray()]);
          const before = await seen();
          await open(online, userId);
          await db.syncState.delete(REMOVED_KEY); // they were invited again
          return (await seen()) !== before;
        }),
      ),

    renewIds: (copyPhoto) =>
      attempt("[data/deviceHousehold.renewIds]", async () => {
        const { household, me } = await requireCurrent();
        const renewed = { ...household, id: newId(), createdBy: null };
        const owner = { ...(me ?? dataOf(notFound("[data/deviceHousehold.renewIds]"))), role: "owner" as const };
        // Their own ID until they are signed in for good, so that `keep` finds what they paid.
        const move = { householdId: renewed.id, person: { from: owner.userId, to: owner.userId }, newIds: true };
        const moved = movedRecords(await readRecords(tables, household.id), move);
        // First, because a transaction does not wait for a file. A copy that is not needed goes at the next clean-up.
        for (const [from, to] of moved.receiptIds) await copyPhoto(from, to);
        await db.transaction("rw", db.tables, async () => {
          await clearCurrent();
          await add(moved.records);
          await db.households.put(renewed);
          await db.members.put({ ...owner, householdId: renewed.id });
          await setHouseholdId(db, renewed.id);
        });
        return renewed;
      }),

    moveInto: (online, userId, copyPhoto) =>
      attempt("[data/deviceHousehold.moveInto]", async () => {
        const { household, me } = await requireCurrent();
        const records = { ...(await readRecords(tables, household.id)), budgets: [], categoryPreferences: [] };
        const moved = movedRecords(records, {
          householdId: online.household.id,
          person: { from: me?.userId, to: userId },
          newIds: await wasRestored(db),
        });
        for (const [from, to] of moved.receiptIds) if (from !== to) await copyPhoto(from, to);
        await db.transaction("rw", db.tables, async () => {
          await clearCurrent();
          await add(moved.records);
          await open(online, userId);
        });
      }),

    replaceWith: (online, userId) =>
      attempt("[data/deviceHousehold.replaceWith]", () =>
        db.transaction("rw", db.tables, async () => {
          await clearCurrent();
          await open(online, userId);
        }),
      ),

    noteRemoval: () =>
      attempt("[data/deviceHousehold.noteRemoval]", async () => {
        await db.syncState.put({ key: REMOVED_KEY, value: new Date().toISOString() });
      }),

    clear: () => attempt("[data/deviceHousehold.clear]", () => db.transaction("rw", db.tables, clearCurrent)),
  };
}
