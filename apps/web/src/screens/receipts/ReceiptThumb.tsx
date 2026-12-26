import type { Receipt } from "@listbud/domain";
import { PhotoThumb } from "@listbud/ui";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

type Props = { receipt: Receipt; number: number; onOpen: () => void; onRemove?: () => void };

/** A small photo of a form or a bill, from the device. */
export function ReceiptThumb({ receipt, ...props }: Props) {
  const { url } = useReceiptUrl(receipt, "small");
  return <PhotoThumb {...props} url={url} isPdf={receipt.mimeType === "application/pdf"} />;
}
