import type { ReceiptItem } from "@listbud/ledger";
import { thumbnailId } from "@listbud/receipts";
import { ReceiptTile } from "@listbud/ui";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

type Props = { item: ReceiptItem; onPress: () => void };

/** One receipt of the grid, with its small photo from the device. */
export function ReceiptThumbnail({ item: { receipt, record, takenOn }, onPress }: Props) {
  const url = useReceiptUrl(thumbnailId(receipt.id));
  return (
    <ReceiptTile
      name={record?.name ?? null}
      amount={record?.amount ?? null}
      takenOn={takenOn}
      url={url}
      isPdf={receipt.mimeType === "application/pdf"}
      onPress={onPress}
    />
  );
}
