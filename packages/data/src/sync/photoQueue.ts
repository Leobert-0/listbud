import type { Receipt } from "@listbud/domain";
import type { ListBudDb } from "../db";

export type PhotoQueue = {
  /** Photos that this device still has to send, oldest first. Their records are on the server already. */
  waiting(householdId: string): Promise<Receipt[]>;
  /** The server has it, or there is no photo here to send. */
  done(id: string): Promise<void>;
};

export function createPhotoQueue(db: ListBudDb): PhotoQueue {
  return {
    waiting: (householdId) =>
      db.receipts
        .where({ uploadStatus: "local" })
        .filter((receipt) => receipt.householdId === householdId && receipt.deletedAt === null && receipt.rev > 0)
        .sortBy("capturedAt"),
    done: async (id) => void (await db.receipts.update(id, { uploadStatus: "uploaded" })),
  };
}
