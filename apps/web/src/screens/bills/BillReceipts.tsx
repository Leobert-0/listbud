import { MAX_RECEIPTS_PER_RECORD, type Receipt, type ReceiptLink } from "@listbud/domain";
import { PhotoField, SectionHeading } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCapture } from "@/providers/CaptureProvider";
import { CaptureLayer } from "@/screens/capture/CaptureLayer";
import { ReceiptThumb } from "@/screens/receipts/ReceiptThumb";

type Props = { periodId: string; receipts: readonly Receipt[]; canEdit: boolean };

/** The photos of this due date: the paper bill first, then the proofs of its payments. */
export function BillReceipts({ periodId, receipts, canEdit }: Props) {
  const { t } = useTranslation("receipts");
  const navigate = useNavigate();
  const { send } = useCapture();
  const [isAdding, setIsAdding] = useState(false);
  const link: ReceiptLink = { entity: "billPeriod", id: periodId };
  const ofBill = receipts.filter(({ linkedTo }) => linkedTo?.entity === "billPeriod");
  const ofPayments = receipts.filter(({ linkedTo }) => linkedTo?.entity === "payment");
  const shown = [...ofBill, ...ofPayments];
  if (shown.length === 0 && !canEdit) return null;
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("title")} />
      <PhotoField
        label={t("title")}
        hideLabel
        count={shown.length}
        // Only the photos of the bill itself count. A payment has room of its own.
        max={MAX_RECEIPTS_PER_RECORD + ofPayments.length}
        {...(canEdit && {
          onAdd: () => {
            send({ type: "START" });
            setIsAdding(true);
          },
        })}
      >
        {shown.map((receipt, index) => (
          <ReceiptThumb
            key={receipt.id}
            receipt={receipt}
            number={index + 1}
            onOpen={() => void navigate({ to: "/receipts/$receiptId", params: { receiptId: receipt.id } })}
          />
        ))}
      </PhotoField>
      {isAdding ? <CaptureLayer linkedTo={link} onSaved={() => undefined} onClose={() => setIsAdding(false)} /> : null}
    </section>
  );
}
