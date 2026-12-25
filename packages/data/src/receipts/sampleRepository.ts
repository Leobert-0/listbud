import { ok } from "@listbud/domain";
import { newestFirst } from "../dateRange";
import type { ReceiptRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { checkRoom, isSameLink } from "./links";

export function createSampleReceipts({ receipts }: SampleStore): ReceiptRepository {
  return {
    async list({ linkedTo } = {}) {
      const matches = receipts.list().filter((row) => linkedTo === undefined || isSameLink(row.linkedTo, linkedTo));
      return ok(matches.sort(newestFirst(({ capturedAt }) => capturedAt)));
    },
    get: async (id) => receipts.find(id),
    async create(input) {
      const room = checkRoom(receipts.list(), input.id, input.linkedTo);
      return room.ok ? receipts.save({ ...input, uploadStatus: "local", remotePath: null }) : room;
    },
    async link(id, linkedTo) {
      const found = receipts.find(id);
      if (!found.ok) return found;
      const room = checkRoom(receipts.list(), id, linkedTo);
      return room.ok ? receipts.save({ ...found.data, linkedTo }) : room;
    },
    remove: async (id) => receipts.remove(id),
  };
}
