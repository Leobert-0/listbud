import type { RotateDeg } from "@listbud/receipts";
import { Button, ErrorNote, PHOTO_ZOOM, PhotoControl, PhotoViewer } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { FileText, ImageOff, RotateCw, Share2, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { StackShell } from "@/layout/StackShell";
import { useCurrentMember } from "@/lib/queries";
import { useReceiptActions, useReceiptItems } from "@/lib/receiptQueries";
import { useReceiptUrl } from "@/lib/useReceiptUrl";
import { useShareReceipt } from "@/lib/useShareReceipt";
import { type Destination, LinkSheet } from "@/screens/capture/LinkSheet";
import { LinkedRecord } from "./LinkedRecord";
import { ReceiptMenu } from "./ReceiptMenu";

const nextTurn = { 0: 90, 90: 180, 180: 270, 270: 0 } as const;

/** M-15 */
export function ReceiptViewerScreen({ receiptId }: { receiptId: string }) {
  const { t } = useTranslation(["receipts", "errors"]);
  const navigate = useNavigate();
  const { query, items } = useReceiptItems();
  const member = useCurrentMember();
  const url = useReceiptUrl(receiptId);
  const share = useShareReceipt();
  const { link } = useReceiptActions();
  // Only the view turns. The photo stays as it was saved.
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const [zoom, setZoom] = useState(1);
  const [isBroken, setIsBroken] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const item = items.find(({ receipt }) => receipt.id === receiptId);

  if (query.isError || (query.data && !item)) {
    return (
      <StackShell title={t("viewer.title")}>
        <ErrorNote
          message={t(query.error?.messageKey ?? "errors:record.notFound")}
          onRetry={() => void query.refetch()}
        />
      </StackShell>
    );
  }
  if (!item || !member) return <PhotoShell title={t("viewer.title")} photo={null} controls={null} />;

  const { receipt, record } = item;
  const canEdit = member.role !== "viewer";
  const isPdf = receipt.mimeType === "application/pdf";
  const isMissing = url === null || isBroken;
  const isZoomed = zoom > 1;
  const choose = (destination: Destination) => {
    setLinkOpen(false);
    if (destination.type === "newExpense") void navigate({ to: "/expenses/new", search: { photo: receiptId } });
    else if (destination.type === "record") void link(receipt, destination.link, destination.name);
  };

  return (
    <>
      <PhotoShell
        title={t("viewer.title")}
        action={canEdit ? <ReceiptMenu receipt={receipt} /> : null}
        photo={
          isMissing ? (
            <p className="grid justify-items-center gap-3 text-center text-body">
              <ImageOff aria-hidden className="size-12" />
              {t("errors:files.missing")}
            </p>
          ) : isPdf ? (
            <p className="grid justify-items-center gap-3 text-body">
              <FileText aria-hidden className="size-12" />
              {t("review.pdf", { size: Math.ceil(receipt.sizeBytes / 1024) })}
            </p>
          ) : url ? (
            <PhotoViewer
              src={url}
              alt={t("viewer.photo")}
              rotateDeg={rotateDeg}
              zoom={zoom}
              onZoomChange={setZoom}
              onError={() => setIsBroken(true)}
            />
          ) : null
        }
        controls={
          isMissing ? null : (
            <>
              {isPdf ? null : (
                <>
                  <PhotoControl
                    icon={isZoomed ? ZoomOut : ZoomIn}
                    label={isZoomed ? t("review.zoomOut") : t("review.zoomIn")}
                    onPress={() => setZoom(isZoomed ? 1 : PHOTO_ZOOM)}
                  />
                  <PhotoControl
                    icon={RotateCw}
                    label={t("viewer.rotate")}
                    onPress={() => setRotateDeg(nextTurn[rotateDeg])}
                  />
                </>
              )}
              <PhotoControl icon={Share2} label={t("viewer.share")} onPress={() => void share(item)} />
            </>
          )
        }
        footer={
          record ? (
            <LinkedRecord record={record} />
          ) : canEdit ? (
            <Button variant="slate-on-dark" onClick={() => setLinkOpen(true)}>
              {t("viewer.link")}
            </Button>
          ) : (
            <p className="py-3 text-center text-body">{t("filter.unlinked")}</p>
          )
        }
      />
      <LinkSheet open={linkOpen} onOpenChange={setLinkOpen} isSaved onChoose={choose} />
    </>
  );
}
