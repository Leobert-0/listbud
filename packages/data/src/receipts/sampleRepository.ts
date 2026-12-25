import { ok, receiptKindOf } from "@listbud/domain";
import { newestFirst } from "../dateRange";
import type { ReceiptRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { checkRoom, isSameLink } from "./links";

export function createSampleReceipts({ receipts }: SampleStore): ReceiptRepository {
  const announced = new Map<string, Date>();
  return {
    async list({ linkedTo } = {}) {
      const matches = receipts.list().filter((row) => linkedTo === undefined || isSameLink(row.linkedTo, linkedTo));
      return ok(matches.sort(newestFirst(({ capturedAt }) => capturedAt)));
    },
    get: async (id) => receipts.find(id),
    async create(input) {
      const room = checkRoom(receipts.list(), input.id, input.linkedTo);
      if (!room.ok) return room;
      announced.delete(input.id);
      return receipts.save({ ...input, uploadStatus: "local", remotePath: null });
    },
    async announce(id, now) {
      announced.set(id, now);
      return ok(undefined);
    },
    leftOver: async (before) => ok([...announced].filter(([, at]) => at < before).map(([id]) => id)),
    async forget(id) {
      announced.delete(id);
      return ok(undefined);
    },
    async link(id, linkedTo) {
      const found = receipts.find(id);
      if (!found.ok) return found;
      const room = checkRoom(receipts.list(), id, linkedTo);
      if (!room.ok) return room;
      return receipts.save({ ...found.data, linkedTo, kind: linkedTo ? receiptKindOf(linkedTo) : found.data.kind });
    },
    remove: async (id) => receipts.remove(id),
    async restore(receipt) {
      const room = checkRoom(receipts.list(), receipt.id, receipt.linkedTo);
      return room.ok ? receipts.save(receipt) : room;
    },
  };
}
