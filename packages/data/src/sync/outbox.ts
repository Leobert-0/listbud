import { type AppError, newId, type OutboxEntry } from "@listbud/domain";
import { liveQuery } from "dexie";
import type { ListBudDb } from "../db";
import { FINISHED_KEY, REMOVED_KEY } from "../local/currentHousehold";
import { type AnyRecord, rowsOf, type SyncedEntity } from "./recordTables";

/** A payment needs its period on the server, and a period its bill. */
export const SYNC_ORDER: readonly SyncedEntity[] = [
  "customCategories",
  "bills",
  "billPeriods",
  "payments",
  "expenses",
  "budgets",
  "categoryPreferences",
  "receipts",
];
const FIRST_WAIT_MS = 5_000;
const LONGEST_WAIT_MS = 15 * 60_000;
/** After so many refusals an entry waits for the person. */
export const MOST_FAILURES = 10;

/** 5 seconds, then twice as long each time, up to 15 minutes. */
export const waitAfter = (failures: number): number =>
  Math.min(FIRST_WAIT_MS * 2 ** Math.max(0, failures - 1), LONGEST_WAIT_MS);

export type Change = { entry: OutboxEntry; entity: SyncedEntity; record: AnyRecord };

/** What the person can know about sync. */
export type SyncProgress = {
  /** Records that wait to be sent. */
  records: number;
  /** Photos that wait to be sent. */
  photos: number;
  /** What the server refused, with the record that it is about. */
  problems: Change[];
  /** When a run last got to its end. Null before the first time. */
  finishedAt: string | null;
  /** This account is not in the household any more, and its records are still here. */
  removed: boolean;
};

export type Outbox = {
  /** What can be sent now, in the order in which the server needs it. One entry for each record. */
  ready(now: Date): Promise<Change[]>;
  /** Before sending. An edit from now on gets an entry of its own. Returns the records as they are at this moment. */
  startSending(changes: readonly Change[]): Promise<Change[]>;
  /** The server has it, with this number. */
  applied(change: Change, rev: number): Promise<void>;
  /** The server has a version that is as good. An edit that was made meanwhile is compared with it again. */
  tookTheirs(change: Change, theirs: AnyRecord): Promise<void>;
  /** Both sides changed it. Theirs counts from now on, and mine is kept for the person to look at. */
  conflict(change: Change, theirs: AnyRecord): Promise<void>;
  /** The server refused it. It is tried again later, up to ten times. */
  refused(change: Change, reason: AppError["messageKey"], now: Date): Promise<void>;
  /** When the next refused entry may be tried again. */
  nextRetry(): Promise<Date | null>;
  /** The person wants to try the refused ones now. */
  retryAll(): Promise<void>;
  /** Calls when something new has to be sent. What waits already, or is tried again, is not new. */
  onNew(listener: () => void): () => void;
  /** A run got to its end. */
  finished(now: Date): Promise<void>;
  /** Calls at once and after every change, also of another tab. Returns how to stop. */
  watch(listener: (progress: SyncProgress) => void): () => void;
};

const isStuck = ({ failures }: OutboxEntry) => failures >= MOST_FAILURES;

export function createOutbox(db: ListBudDb): Outbox {
  const entriesOf = (entity: SyncedEntity, entityId: string) => db.outbox.where({ entity, entityId });
  return {
    ready: (now) =>
      db.transaction("r", db.tables, async () => {
        const entries = await db.outbox.orderBy("createdAt").toArray();
        const changes: Change[] = [];
        const seen = new Set<string>();
        for (const entity of SYNC_ORDER) {
          for (const entry of entries) {
            if (entry.entity !== entity) continue;
            const key = `${entity} ${entry.entityId}`;
            // The older entry of a record goes first, also when it has to wait.
            if (seen.has(key)) continue;
            seen.add(key);
            if (isStuck(entry) || (entry.retryAt && new Date(entry.retryAt) > now)) continue;
            const record = await rowsOf(db, entity).get(entry.entityId);
            if (record) changes.push({ entry, entity, record });
          }
        }
        return changes;
      }),

    startSending: (changes) =>
      db.transaction("rw", db.tables, async () => {
        const current: Change[] = [];
        for (const { entry, entity } of changes) {
          const record = await rowsOf(db, entity).get(entry.entityId);
          const waiting = await db.outbox.get(entry.id);
          if (!record || !waiting) continue;
          const sent = { ...waiting, attempts: waiting.attempts + 1 };
          await db.outbox.put(sent);
          current.push({ entry: sent, entity, record });
        }
        return current;
      }),

    applied: ({ entry, entity }, rev) =>
      db.transaction("rw", db.tables, async () => {
        const rows = rowsOf(db, entity);
        const record = await rows.get(entry.entityId);
        // Only the number: the person may have changed the record while it was on its way.
        if (record) await rows.put({ ...record, rev });
        await db.outbox.delete(entry.id);
      }),

    tookTheirs: ({ entry, entity }, theirs) =>
      db.transaction("rw", db.tables, async () => {
        await db.outbox.delete(entry.id);
        const later = entriesOf(entity, entry.entityId);
        if ((await later.count()) > 0) await later.modify({ op: "insert" });
        else if (await rowsOf(db, entity).get(entry.entityId)) await rowsOf(db, entity).replace(theirs);
      }),

    conflict: ({ entry, entity }, theirs) =>
      db.transaction("rw", db.tables, async () => {
        const rows = rowsOf(db, entity);
        const mine = await rows.get(entry.entityId);
        // Gone when another household was opened meanwhile.
        if (!mine) return;
        const createdAt = new Date().toISOString();
        await db.conflicts.add({ id: newId(), entity, entityId: entry.entityId, mine, theirs, createdAt });
        await rows.replace(theirs);
        await entriesOf(entity, entry.entityId).delete();
      }),

    refused: async ({ entry }, reason, now) => {
      const failures = entry.failures + 1;
      const retryAt = new Date(now.getTime() + waitAfter(failures)).toISOString();
      await db.outbox.update(entry.id, { failures, retryAt, lastError: reason });
    },

    async nextRetry() {
      const waiting = await db.outbox.filter((entry) => entry.retryAt !== null && !isStuck(entry)).toArray();
      const [first] = waiting.map(({ retryAt }) => retryAt ?? "").sort();
      return first ? new Date(first) : null;
    },

    async retryAll() {
      await db.outbox.filter(({ failures }) => failures > 0).modify({ failures: 0, retryAt: null });
    },

    onNew(listener) {
      let known: Set<string> | null = null;
      const subscription = liveQuery(() => db.outbox.toCollection().primaryKeys()).subscribe({
        next: (ids) => {
          if (known && ids.some((id) => !known?.has(id))) listener();
          known = new Set(ids);
        },
      });
      return () => subscription.unsubscribe();
    },

    finished: async (now) => void (await db.syncState.put({ key: FINISHED_KEY, value: now.toISOString() })),

    watch(listener) {
      const read = async (): Promise<SyncProgress> => {
        const entries = await db.outbox.toArray();
        const problems: Change[] = [];
        for (const entry of entries.filter(({ failures }) => failures > 0)) {
          const entity = entry.entity as SyncedEntity;
          const record = await rowsOf(db, entity).get(entry.entityId);
          if (record) problems.push({ entry, entity, record });
        }
        return {
          records: new Set(entries.map(({ entity, entityId }) => `${entity} ${entityId}`)).size,
          photos: await db.receipts
            .where({ uploadStatus: "local" })
            .filter(({ deletedAt }) => deletedAt === null)
            .count(),
          problems,
          finishedAt: (await db.syncState.get(FINISHED_KEY))?.value ?? null,
          removed: (await db.syncState.get(REMOVED_KEY)) !== undefined,
        };
      };
      const subscription = liveQuery(read).subscribe({ next: listener });
      return () => subscription.unsubscribe();
    },
  };
}
