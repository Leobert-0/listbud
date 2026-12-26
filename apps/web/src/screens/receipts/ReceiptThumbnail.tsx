import type { ReceiptItem } from "@listbud/ledger";
import { ReceiptTile } from "@listbud/ui";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

type Props = { item: ReceiptItem; isOpen: boolean; onPress: () => void };

/** One receipt of the grid, with its small photo from the device. */
export function ReceiptThumbnail({ item: { receipt, record, takenOn }, isOpen, onPress }: Props) {
  const { url } = useReceiptUrl(receipt, "small");
  return (
    <ReceiptTile
      name={record?.name ?? null}
      amount={record?.amount ?? null}
      takenOn={takenOn}
      url={url}
      isPdf={receipt.mimeType === "application/pdf"}
      isOpen={isOpen}
      onPress={onPress}
    />
  );
}
