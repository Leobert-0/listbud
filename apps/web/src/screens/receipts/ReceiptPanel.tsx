import type { ReceiptItem } from "@listbud/ledger";
import { Button } from "@listbud/ui";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { StackShell } from "@/layout/StackShell";
import { LinkedRecord } from "./LinkedRecord";
import { ReceiptLook } from "./ReceiptLook";
import { ReceiptMenu } from "./ReceiptMenu";
import { ReceiptPhoto } from "./ReceiptPhoto";

type Props = { item: ReceiptItem; canEdit: boolean; onShare: () => void; onLink: () => void };

/** W-05: a receipt in the side panel, with its record. The photo opens over the whole window. */
export function ReceiptPanel({ item: { receipt, record }, canEdit, onShare, onLink }: Props) {
  const { t } = useTranslation("receipts");
  const [isLarge, setIsLarge] = useState(false);
  return (
    <StackShell
      title={t("viewer.title")}
      action={canEdit ? <ReceiptMenu receipt={receipt} /> : null}
      footer={
        !record && canEdit ? (
          <ActionBand>
            <Button variant="primary" onClick={onLink} className="w-full">
              {t("viewer.link")}
            </Button>
          </ActionBand>
        ) : null
      }
    >
      <div className="grid justify-items-start gap-4">
        <div className="w-full">
          <ReceiptPhoto receipt={receipt} alt={t("viewer.photo")} onOpen={() => setIsLarge(true)} />
        </div>
        <Button variant="slate" size="sm" icon={<Share2 aria-hidden className="size-5" />} onClick={onShare}>
          {t("viewer.share")}
        </Button>
      </div>
      {record ? <LinkedRecord record={record} /> : <p>{t("filter.unlinked")}</p>}
      {isLarge ? <ReceiptLook receipt={receipt} onClose={() => setIsLarge(false)} /> : null}
    </StackShell>
  );
}
