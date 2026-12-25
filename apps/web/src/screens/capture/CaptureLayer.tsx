import type { Receipt, ReceiptLink } from "@listbud/domain";
import { Dialog, FullScreenContent } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LeaveDialog } from "@/layout/LeaveDialog";
import { useCapture } from "@/providers/CaptureProvider";
import { CaptureSheet } from "./CaptureSheet";
import { ReviewPhoto } from "./ReviewPhoto";
import { useLeaveWords } from "./useLeaveWords";

type Props = {
  /** Null saves the photo for later. A form links it together with its record. */
  linkedTo: ReceiptLink | null;
  onSaved: (receipt: Receipt) => void;
  onClose: () => void;
};

/**
 * M-12 and M-13 on top of another screen, so that a form below keeps what was typed.
 * Show it only while it is open, and send START to the capture first.
 */
export function CaptureLayer({ linkedTo, onSaved, onClose }: Props) {
  const { t } = useTranslation("receipts");
  const { draft, send, save } = useCapture();
  const [isLeaving, setIsLeaving] = useState(false);
  const words = useLeaveWords();
  const giveUp = () => {
    send({ type: "CANCEL" });
    onClose();
  };

  if (!draft) return <CaptureSheet open onOpenChange={(open) => (open ? undefined : giveUp())} />;
  return (
    <>
      <Dialog open onOpenChange={(open) => (open ? undefined : setIsLeaving(true))}>
        <FullScreenContent title={t("review.title")}>
          <ReviewPhoto
            key={draft.id}
            draft={draft}
            onClose={() => setIsLeaving(true)}
            onUse={async (rotateDeg) => {
              const receipt = await save({ rotateDeg, linkedTo });
              if (!receipt) return;
              onSaved(receipt);
              onClose();
            }}
          />
        </FullScreenContent>
      </Dialog>
      <LeaveDialog open={isLeaving} words={words} onKeep={() => setIsLeaving(false)} onLeave={giveUp} />
    </>
  );
}
