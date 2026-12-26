import type { AnyRecord, Change, Outbox } from "@listbud/data";
import { track } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asError, toAppError } from "./errors";
import { fromRow, isSameContent, syncedTables, toRow } from "./tables";

/** A first sync has hundreds of new records. */
const MOST_AT_ONCE = 100;

export type PushResult = { pushed: number; failed: number; conflicts: number };
type Outcome = "applied" | "refused" | "conflict";
type Parts = {
  supabase: SupabaseClient;
  outbox: Outbox;
  now: () => Date;
  /** Called when a record on this device was replaced by the one of the server. */
  onReplaced?: () => void;
};
type Answer<T> = { data: T; error: { code?: string; message: string } | null; status: number };

/** Not about this record: the connection, the server, the session or too many requests. The whole run waits. */
const concernsTheRun = (status: number) => status === 0 || status === 401 || status === 429 || status >= 500;

function orStop<T>({ data, error, status }: Answer<T>): Answer<T> {
  if (error && concernsTheRun(status)) throw asError(error);
  return { data, error, status };
}

/** Sends everything that waits. Throws when the run has to stop; what was sent until then counts. */
export async function pushChanges({ supabase, outbox, now, onReplaced }: Parts): Promise<PushResult> {
  const result: PushResult = { pushed: 0, failed: 0, conflicts: 0 };
  const startedAt = now();

  const send = async (change: Change): Promise<Outcome> =>
    change.record.rev === 0 ? settle(change, await insert([change])) : update(change, change.record.rev);

  /** Returns the numbers of the rows that are new on the server. A row that was there already is left out. */
  async function insert(changes: readonly Change[]): Promise<Map<string, number> | Refusal> {
    const { table } = syncedTables[changes[0]?.entity ?? "bills"];
    const rows = changes.map(({ entity, record, entry }) => ({ ...toRow(entity, record), last_mutation_id: entry.id }));
    const { data, error } = orStop(
      await supabase.from(table).upsert(rows, { onConflict: "id", ignoreDuplicates: true }).select("id,rev"),
    );
    if (error) return { refusal: error };
    return new Map((data as { id: string; rev: number }[]).map(({ id, rev }) => [id, rev]));
  }

  async function settle(change: Change, inserted: Map<string, number> | Refusal): Promise<Outcome> {
    if ("refusal" in inserted) return refuse(change, inserted.refusal);
    const rev = inserted.get(change.entry.entityId);
    if (rev === undefined) return compare(change);
    await outbox.applied(change, rev);
    return "applied";
  }

  async function update(change: Change, baseRev: number): Promise<Outcome> {
    const { entity, record, entry } = change;
    const { data, error } = orStop(
      await supabase
        .from(syncedTables[entity].table)
        .update({ ...toRow(entity, record), last_mutation_id: entry.id })
        .eq("id", entry.entityId)
        .eq("rev", baseRev)
        .select("rev"),
    );
    if (error) return refuse(change, error);
    const [row] = data as { rev: number }[];
    if (!row) return compare(change);
    await outbox.applied(change, row.rev);
    return "applied";
  }

  /** The server did not take it, because it has another version than this device knew. */
  async function compare(change: Change): Promise<Outcome> {
    const { entity, record, entry } = change;
    const { data, error } = orStop(
      await supabase.from(syncedTables[entity].table).select("*").eq("id", entry.entityId),
    );
    if (error) return refuse(change, error);
    const [row] = data as (Record<string, unknown> & { rev: number })[];
    // There, but not for this person: a viewer by now, or an ID that belongs to another household.
    if (!row) return refuse(change, NOT_ALLOWED);
    // An earlier attempt did arrive, and only its reply was lost.
    if (row.last_mutation_id === entry.id) {
      await outbox.applied(change, row.rev);
      return "applied";
    }
    // Nobody was faster, so this person may see the record and not change it.
    if (row.rev === record.rev) return refuse(change, NOT_ALLOWED);
    const theirs = fromRow(entity, row);
    if (isSameContent(entity, record, theirs) || (record.rev === 0 && isUntouchedPeriod(change, record))) {
      await outbox.tookTheirs(change, theirs);
      onReplaced?.();
      return "applied";
    }
    // Both phones made the due date by themselves, and only this one knows the amount.
    if (record.rev === 0 && isUntouchedPeriod(change, theirs)) return update({ ...change, record }, row.rev);
    await outbox.conflict(change, theirs);
    onReplaced?.();
    track("sync_conflict", { entity });
    return "conflict";
  }

  async function refuse(change: Change, error: { code?: string; message: string }): Promise<Outcome> {
    await outbox.refused(change, toAppError(error, `[sync/push.${change.entity}]`).messageKey, now());
    return "refused";
  }

  const count = (outcome: Outcome) => {
    if (outcome === "applied") result.pushed += 1;
    else if (outcome === "refused") result.failed += 1;
    else result.conflicts += 1;
  };

  /** Again, because the next entry of a record is ready when the one before it is done. */
  for (;;) {
    // Refused ones wait longer than this moment, so this comes to an end.
    const batches = batchesOf(await outbox.ready(startedAt));
    if (batches.length === 0) return result;
    for (const batch of batches) {
      const changes = await outbox.startSending(batch);
      if (changes.length > 1) {
        const inserted = await insert(changes);
        if (!("refusal" in inserted)) {
          for (const change of changes) count(await settle(change, inserted));
          continue;
        }
        // One of them is not right. One by one, the others get through.
      }
      for (const change of changes) count(await send(change));
    }
  }
}

const NOT_ALLOWED = { code: "42501", message: "" };
type Refusal = { refusal: { code?: string; message: string } };

/** New records of one kind together, and every edit on its own. */
function batchesOf(changes: readonly Change[]): Change[][] {
  const batches: Change[][] = [];
  for (const change of changes) {
    const last = batches.at(-1);
    const first = last?.[0];
    const fits =
      first?.entity === change.entity &&
      first.record.rev === 0 &&
      change.record.rev === 0 &&
      (last?.length ?? 0) < MOST_AT_ONCE;
    if (fits) last?.push(change);
    else batches.push([change]);
  }
  return batches;
}

/** The app makes due dates by itself, so one without an amount is nobody's work. */
const isUntouchedPeriod = ({ entity }: Change, { amountCentavos, usage, deletedAt }: AnyRecord) =>
  entity === "billPeriods" && amountCentavos === null && usage === null && deletedAt === null;
