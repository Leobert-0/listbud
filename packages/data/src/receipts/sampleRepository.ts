import { err, MAX_RECEIPTS_PER_RECORD, ok, type ReceiptLink, type Result } from "@listbud/domain";
import { newestFirst } from "../dateRange";
import type { ReceiptRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";

const isSameLink = (a: ReceiptLink | null, b: ReceiptLink | null): boolean =>
  a?.id === b?.id && a?.entity === b?.entity;

export function createSampleReceipts({ receipts }: SampleStore): ReceiptRepository {
  /** `id` is the receipt that wants the place, so linking it again is never refused. */
  function checkRoom(id: string, linkedTo: ReceiptLink | null): Result<void> {
    if (!linkedTo) return ok(undefined);
    const others = receipts.list().filter((receipt) => receipt.id !== id && isSameLink(receipt.linkedTo, linkedTo));
    if (others.length < MAX_RECEIPTS_PER_RECORD) return ok(undefined);
    return err({ code: "invalid-data", messageKey: "errors:receipts.tooMany", context: "[data/sample.receipts.link]" });
  }

  return {
    async list({ linkedTo } = {}) {
      const matches = receipts.list().filter((row) => linkedTo === undefined || isSameLink(row.linkedTo, linkedTo));
      return ok(matches.sort(newestFirst(({ capturedAt }) => capturedAt)));
    },
    get: async (id) => receipts.find(id),
    async create(input) {
      const room = checkRoom(input.id, input.linkedTo);
      return room.ok ? receipts.save({ ...input, uploadStatus: "local", remotePath: null }) : room;
    },
    async link(id, linkedTo) {
      const found = receipts.find(id);
      if (!found.ok) return found;
      const room = checkRoom(id, linkedTo);
      return room.ok ? receipts.save({ ...found.data, linkedTo }) : room;
    },
    remove: async (id) => receipts.remove(id),
  };
}
