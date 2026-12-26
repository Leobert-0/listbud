import type { Receipt } from "@listbud/domain";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@listbud/ui";
import { EllipsisVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSlot } from "@/layout/slot";
import { useReceiptActions } from "@/lib/receiptQueries";
import { useGoBack } from "@/lib/useGoBack";

export function ReceiptMenu({ receipt }: { receipt: Receipt }) {
  const { t } = useTranslation("receipts");
  const goBack = useGoBack();
  // The viewer of a phone is navy, and the side panel is not.
  const onDark = useSlot() === "screen";
  const { remove } = useReceiptActions();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={onDark ? "icon-on-dark" : "icon"} aria-label={t("viewer.menu")}>
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          tone="danger"
          onSelect={() => {
            // First leave, so that this screen does not say for a moment that the receipt is gone.
            goBack();
            void remove(receipt);
          }}
        >
          {t("viewer.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
