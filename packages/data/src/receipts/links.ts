import { err, MAX_RECEIPTS_PER_RECORD, ok, type Receipt, type ReceiptLink, type Result } from "@listbud/domain";

export const isSameLink = (a: ReceiptLink | null, b: ReceiptLink | null): boolean =>
  a?.id === b?.id && a?.entity === b?.entity;

/** `id` is the receipt that wants the place, so linking it again is never refused. */
export function checkRoom(receipts: readonly Receipt[], id: string, linkedTo: ReceiptLink | null): Result<void> {
  if (!linkedTo) return ok(undefined);
  const others = receipts.filter((receipt) => receipt.id !== id && isSameLink(receipt.linkedTo, linkedTo));
  if (others.length < MAX_RECEIPTS_PER_RECORD) return ok(undefined);
  return err({ code: "invalid-data", messageKey: "errors:receipts.tooMany", context: "[data/receipts.link]" });
}
