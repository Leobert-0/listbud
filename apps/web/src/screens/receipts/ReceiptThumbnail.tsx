import type { ReceiptItem } from "@listbud/ledger";
import { thumbnailId } from "@listbud/receipts";
import { ReceiptTile } from "@listbud/ui";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

/** One receipt of the grid, with its small photo from the device. */
export function ReceiptThumbnail({ item: { receipt, record, takenOn } }: { item: ReceiptItem }) {
  const url = useReceiptUrl(thumbnailId(receipt.id));
  return (
    <ReceiptTile
      name={record?.name ?? null}
      amount={record?.amount ?? null}
      takenOn={takenOn}
      url={url}
      isPdf={receipt.mimeType === "application/pdf"}
    />
  );
}
