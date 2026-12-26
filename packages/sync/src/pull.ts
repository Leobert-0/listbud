import { type AnyRecord, type Inbox, SYNC_ORDER, type SyncedEntity } from "@listbud/data";
import { logError } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asError } from "./errors";
import { fromRow, syncedTables } from "./tables";

const PAGE_SIZE = 500;
/** Rows that were being saved during the last pull can have an earlier time than the last one that came. */
const OVERLAP_MS = 2 * 60_000;

type Row = Record<string, unknown> & { id: string; updated_at: string };
type Parts = {
  supabase: SupabaseClient;
  inbox: Inbox;
  householdId: string;
  /** Called after each page that changed something, also when the pull fails later. */
  onChanged?: () => void;
  pageSize?: number;
};

/** Reads what others changed. Returns how many records are different on this device. */
export async function pullChanges(parts: Parts): Promise<number> {
  let changed = 0;
  for (const entity of SYNC_ORDER) changed += await pullEntity(entity, parts);
  return changed;
}

async function pullEntity(
  entity: SyncedEntity,
  { supabase, inbox, householdId, onChanged, pageSize = PAGE_SIZE }: Parts,
): Promise<number> {
  const known = await inbox.cursor(entity);
  let last: Row | undefined;
  let changed = 0;
  /** Reading goes on, but the next pull starts here again. A newer app will understand it. */
  let unreadable: string | undefined;

  for (;;) {
    let query = supabase.from(syncedTables[entity].table).select("*").eq("household_id", householdId);
    if (last) {
      // After the last row and not at a number: a record that is edited meanwhile moves to the end, and the rest move up.
      const { updated_at: moment, id } = last;
      query = query.or(`updated_at.gt."${moment}",and(updated_at.eq."${moment}",id.gt."${id}")`);
    } else if (known !== null) {
      query = query.gt("updated_at", new Date(new Date(known).getTime() - OVERLAP_MS).toISOString());
    }
    const { data, error } = await query.order("updated_at").order("id").limit(pageSize);
    if (error) throw asError(error);
    const rows = data as Row[];
    last = rows.at(-1);
    if (!last) return changed;

    const records: AnyRecord[] = [];
    for (const row of rows) {
      try {
        records.push(fromRow(entity, row));
      } catch (cause) {
        logError(`[sync/pull.${entity}]`, cause);
        unreadable ??= row.updated_at;
      }
    }
    const different = await inbox.apply(entity, { householdId, records, cursor: unreadable ?? last.updated_at });
    if (different > 0) onChanged?.();
    changed += different;
    if (rows.length < pageSize) return changed;
  }
}
