import type { Receipt } from "@listbud/domain";
import { PhotoViewer } from "@listbud/ui";
import { FileText, ImageOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReceiptUrl } from "@/lib/useReceiptUrl";

type Props = Pick<ComponentProps<typeof PhotoViewer>, "rotateDeg" | "zoom" | "onZoomChange"> & {
  receipt: Receipt;
} & ReceiptUrl;

/** A saved receipt on navy: the photo, or what there is in place of it. */
export function ReceiptImage({ receipt, url, problem, ...viewer }: Props) {
  const { t } = useTranslation(["receipts", "errors"]);
  const [isBroken, setIsBroken] = useState(false);
  if (url === null || isBroken) {
    return (
      <p className="grid justify-items-center gap-3 text-center text-body">
        <ImageOff aria-hidden className="size-12" />
        {t(problem ?? "errors:files.missing")}
      </p>
    );
  }
  if (receipt.mimeType === "application/pdf") {
    return (
      <p className="grid justify-items-center gap-3 text-body">
        <FileText aria-hidden className="size-12" />
        {t("review.pdf", { size: Math.ceil(receipt.sizeBytes / 1024) })}
      </p>
    );
  }
  return url ? <PhotoViewer {...viewer} src={url} alt={t("viewer.photo")} onError={() => setIsBroken(true)} /> : null;
}
