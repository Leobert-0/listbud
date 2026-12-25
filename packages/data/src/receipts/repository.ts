import { receiptKindOf } from "@listbud/domain";
import { newestFirst } from "../dateRange";
import { attempt, dataOf } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { ReceiptRepository } from "../repositories";
import { findLeftOver, forgetAnnounced, noteAnnounced } from "./announced";
import { checkRoom, isSameLink } from "./links";

export function createLocalReceipts({ db, receipts }: LocalTables): ReceiptRepository {
  return {
    list: ({ linkedTo } = {}) =>
      attempt("[data/receipts.list]", async () => {
        const all = await receipts.list();
        const matches = all.filter((row) => linkedTo === undefined || isSameLink(row.linkedTo, linkedTo));
        return matches.sort(newestFirst(({ capturedAt }) => capturedAt));
      }),
    get: (id) => attempt("[data/receipts.get]", () => receipts.find(id)),
    create: (input) =>
      attempt("[data/receipts.create]", () =>
        db.transaction("rw", receipts.tables, async () => {
          dataOf(checkRoom(await receipts.list(), input.id, input.linkedTo));
          const receipt = await receipts.save({ ...input, uploadStatus: "local", remotePath: null });
          await forgetAnnounced(db, input.id);
          return receipt;
        }),
      ),
    announce: (id, now) =>
      attempt("[data/receipts.announce]", async () => {
        await noteAnnounced(db, id, now);
      }),
    leftOver: (before) => attempt("[data/receipts.leftOver]", () => findLeftOver(db, before)),
    forget: (id) => attempt("[data/receipts.forget]", () => forgetAnnounced(db, id)),
    link: (id, linkedTo) =>
      attempt("[data/receipts.link]", () =>
        db.transaction("rw", receipts.tables, async () => {
          const receipt = await receipts.find(id);
          dataOf(checkRoom(await receipts.list(), id, linkedTo));
          return receipts.save({ ...receipt, linkedTo, kind: linkedTo ? receiptKindOf(linkedTo) : receipt.kind });
        }),
      ),
    remove: (id) => attempt("[data/receipts.remove]", () => receipts.remove(id)),
    restore: (receipt) =>
      attempt("[data/receipts.restore]", () =>
        db.transaction("rw", receipts.tables, async () => {
          dataOf(checkRoom(await receipts.list(), receipt.id, receipt.linkedTo));
          return receipts.save(receipt);
        }),
      ),
  };
}
