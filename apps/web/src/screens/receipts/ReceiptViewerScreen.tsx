import type { RotateDeg } from "@listbud/receipts";
import { Button, ErrorNote, PhotoControl } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { StackShell } from "@/layout/StackShell";
import { useSlot } from "@/layout/slot";
import { useCurrentMember } from "@/lib/queries";
import { useReceiptActions, useReceiptItems } from "@/lib/receiptQueries";
import { useReceiptUrl } from "@/lib/useReceiptUrl";
import { useShareReceipt } from "@/lib/useShareReceipt";
import { type Destination, LinkSheet } from "@/screens/capture/LinkSheet";
import { LinkedRecord } from "./LinkedRecord";
import { ReceiptImage } from "./ReceiptImage";
import { ReceiptMenu } from "./ReceiptMenu";
import { ReceiptPanel } from "./ReceiptPanel";
import { RotateControl } from "./RotateControl";
import { ZoomControl } from "./ZoomControl";

/** M-15, and the side panel of W-05 */
export function ReceiptViewerScreen({ receiptId }: { receiptId: string }) {
  const { t } = useTranslation(["receipts", "errors"]);
  const navigate = useNavigate();
  const { query, items } = useReceiptItems();
  const member = useCurrentMember();
  const share = useShareReceipt();
  const { link } = useReceiptActions();
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const [zoom, setZoom] = useState(1);
  const isPanel = useSlot() === "record";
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
  if (!item || !member) {
    if (isPanel) return <StackShell title={t("viewer.title")}>{null}</StackShell>;
    return <PhotoShell title={t("viewer.title")} photo={null} controls={null} />;
  }

  const { receipt, record } = item;
  const canEdit = member.role !== "viewer";
  const isPdf = receipt.mimeType === "application/pdf";
  const choose = (destination: Destination) => {
    setLinkOpen(false);
    if (destination.type === "newExpense") void navigate({ to: "/expenses/new", search: { photo: receiptId } });
    else if (destination.type === "record") void link(receipt, destination.link, destination.name);
  };

  const linkSheet = <LinkSheet open={linkOpen} onOpenChange={setLinkOpen} isSaved onChoose={choose} />;
  if (isPanel) {
    return (
      <>
        <ReceiptPanel item={item} canEdit={canEdit} onShare={() => void share(item)} onLink={() => setLinkOpen(true)} />
        {linkSheet}
      </>
    );
  }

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
                  <RotateControl rotateDeg={rotateDeg} onRotate={setRotateDeg} />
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
      {linkSheet}
    </>
  );
}
