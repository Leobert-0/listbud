import type { Receipt } from "@listbud/domain";
import { Dialog, FullScreenContent } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { useReceiptUrl } from "@/lib/useReceiptUrl";
import { ReceiptImage } from "./ReceiptImage";
import { ZoomControl } from "./ZoomControl";

/** A photo of a form, on top of it. The viewer is another screen, and leaving the form would lose what was typed. */
export function ReceiptLook({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  const { t } = useTranslation("receipts");
  const photo = useReceiptUrl(receipt, "full");
  const [zoom, setZoom] = useState(1);
  const canZoom = photo.url !== null && receipt.mimeType !== "application/pdf";
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <FullScreenContent title={t("viewer.title")}>
        <PhotoShell
          title={t("viewer.title")}
          onClose={onClose}
          photo={<ReceiptImage receipt={receipt} {...photo} zoom={zoom} onZoomChange={setZoom} />}
          controls={canZoom ? <ZoomControl zoom={zoom} onZoomChange={setZoom} /> : null}
        />
      </FullScreenContent>
    </Dialog>
  );
}
