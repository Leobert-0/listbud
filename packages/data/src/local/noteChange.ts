import { type EntityName, newId } from "@listbud/domain";
import type { ListBudDb } from "../db";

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
  await db.outbox.add({ id: newId(), entity, entityId, op, createdAt, attempts: 0, lastError: null });
}
