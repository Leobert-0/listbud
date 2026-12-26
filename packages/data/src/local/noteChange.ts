import { type EntityName, newId } from "@listbud/domain";
import type { ListBudDb } from "../db";

/** An entry that the server has not seen. */
export const NEVER_SENT = { attempts: 0, failures: 0, retryAt: null, lastError: null };

/** Call this in the transaction that writes the record, so that neither can exist alone. */
export async function noteChange(
  db: ListBudDb,
  entity: EntityName,
  entityId: string,
  op: "insert" | "update",
): Promise<void> {
  // An unsent entry always sends the newest version of the record, so one is enough.
  // An entry that was already sent once may have been applied, so it is never reused.
  const unsent = await db.outbox
    .where({ entity, entityId })
    .filter(({ attempts }) => attempts === 0)
    .first();
  if (unsent) return;
  const createdAt = new Date().toISOString();
  await db.outbox.add({ id: newId(), entity, entityId, op, createdAt, ...NEVER_SENT });
}
