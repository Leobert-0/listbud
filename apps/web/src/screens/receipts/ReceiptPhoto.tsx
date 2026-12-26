import type { Receipt } from "@listbud/domain";
import { FileText, ImageOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useReceiptUrl } from "@/lib/useReceiptUrl";

/** For a photo whose size nobody knows: the shape of a sheet of paper. */
const PAPER = { width: 3, height: 4 };

type Props = {
  receipt: Receipt;
  alt: string;
  /** Opens the viewer. */
  onOpen?: () => void;
};

/** A receipt at full width. Its place is there before the photo, so nothing below it moves. */
export function ReceiptPhoto({ onOpen, ...props }: Props) {
  if (!onOpen) return <Photo {...props} />;
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-lg text-left">
      <Photo {...props} />
    </button>
  );
}

function Photo({ receipt, alt }: Omit<Props, "onOpen">) {
  const { t } = useTranslation(["errors"]);
  const { url, problem } = useReceiptUrl(receipt, "full");
  if (receipt.mimeType === "application/pdf") {
    return (
      <span className="flex items-center gap-3 rounded-lg border border-hairline bg-surface p-4 text-body">
        <FileText aria-hidden className="size-6 shrink-0" />
        PDF
      </span>
    );
  }
  if (url === null) {
    return (
      <span className="flex items-center gap-3 rounded-lg bg-surface p-4 text-body text-mute">
        <ImageOff aria-hidden className="size-6 shrink-0" />
        {t(problem ?? "errors:files.missing")}
      </span>
    );
  }
  const width = receipt.width ?? PAPER.width;
  const height = receipt.height ?? PAPER.height;
  return (
    <span
      aria-busy={url === undefined}
      className="block overflow-hidden rounded-lg border border-hairline bg-surface"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {url ? <img src={url} alt={alt} width={width} height={height} className="size-full object-contain" /> : null}
    </span>
  );
}
