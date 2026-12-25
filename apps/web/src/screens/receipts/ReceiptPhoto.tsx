import type { Receipt } from "@listbud/domain";
import { FileText, ImageOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

/** For a photo whose size nobody knows: the shape of a sheet of paper. */
const PAPER = { width: 3, height: 4 };

/** A receipt at full width. Its place is there before the photo, so nothing below it moves. */
export function ReceiptPhoto({ receipt, alt }: { receipt: Receipt; alt: string }) {
  const { t } = useTranslation("errors");
  const url = useReceiptUrl(receipt.id);
  if (receipt.mimeType === "application/pdf") {
    return (
      <p className="flex items-center gap-3 rounded-lg border border-hairline bg-surface p-4 text-body">
        <FileText aria-hidden className="size-6 shrink-0" />
        PDF
      </p>
    );
  }
  if (url === null) {
    return (
      <p className="flex items-center gap-3 rounded-lg bg-surface p-4 text-body text-mute">
        <ImageOff aria-hidden className="size-6 shrink-0" />
        {t("files.missing")}
      </p>
    );
  }
  const width = receipt.width ?? PAPER.width;
  const height = receipt.height ?? PAPER.height;
  return (
    <div
      aria-busy={url === undefined}
      className="overflow-hidden rounded-lg border border-hairline bg-surface"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {url ? <img src={url} alt={alt} width={width} height={height} className="size-full object-contain" /> : null}
    </div>
  );
}
