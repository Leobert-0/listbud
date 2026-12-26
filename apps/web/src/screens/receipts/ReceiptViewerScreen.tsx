import type { RotateDeg } from "@listbud/receipts";
import { Button, ErrorNote, PhotoControl } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { RotateCw, Share2 } from "lucide-react";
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
import { ReceiptImage } from "./ReceiptImage";
import { ReceiptMenu } from "./ReceiptMenu";
import { ZoomControl } from "./ZoomControl";

const nextTurn = { 0: 90, 90: 180, 180: 270, 270: 0 } as const;

/** M-15 */
export function ReceiptViewerScreen({ receiptId }: { receiptId: string }) {
  const { t } = useTranslation(["receipts", "errors"]);
  const navigate = useNavigate();
  const { query, items } = useReceiptItems();
  const member = useCurrentMember();
  const share = useShareReceipt();
  const { link } = useReceiptActions();
  // Only the view turns. The photo stays as it was saved.
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const [zoom, setZoom] = useState(1);
  const [linkOpen, setLinkOpen] = useState(false);
  const item = items.find(({ receipt }) => receipt.id === receiptId);
  const photo = useReceiptUrl(item?.receipt, "full");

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
        photo={<ReceiptImage receipt={receipt} {...photo} rotateDeg={rotateDeg} zoom={zoom} onZoomChange={setZoom} />}
        controls={
          photo.url === null ? null : (
            <>
              {isPdf ? null : (
                <>
                  <ZoomControl zoom={zoom} onZoomChange={setZoom} />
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
