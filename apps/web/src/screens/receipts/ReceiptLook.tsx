import type { Receipt } from "@listbud/domain";
import type { RotateDeg } from "@listbud/receipts";
import { Dialog, FullScreenContent } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { useReceiptUrl } from "@/lib/useReceiptUrl";
import { ReceiptImage } from "./ReceiptImage";
import { RotateControl } from "./RotateControl";
import { ZoomControl } from "./ZoomControl";

/** A photo of a form or of the side panel, on top of it. The viewer is another screen, and leaving the form would lose what was typed. */
export function ReceiptLook({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  const { t } = useTranslation("receipts");
  const photo = useReceiptUrl(receipt, "full");
  const [zoom, setZoom] = useState(1);
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const isPhoto = photo.url !== null && receipt.mimeType !== "application/pdf";
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <FullScreenContent title={t("viewer.title")}>
        <PhotoShell
          title={t("viewer.title")}
          onClose={onClose}
          photo={<ReceiptImage receipt={receipt} {...photo} rotateDeg={rotateDeg} zoom={zoom} onZoomChange={setZoom} />}
          controls={
            isPhoto ? (
              <>
                <ZoomControl zoom={zoom} onZoomChange={setZoom} />
                <RotateControl rotateDeg={rotateDeg} onRotate={setRotateDeg} />
              </>
            ) : null
          }
        />
      </FullScreenContent>
    </Dialog>
  );
}
