import type { Member } from "@listbud/domain";
import { Button, Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type Props = { member: Member | null; onClose: () => void; onRemove: (member: Member) => Promise<void> };

/** Asks first, because nobody can put a person back without a new code. */
export function RemoveDialog({ member, onClose, onRemove }: Props) {
  const { t } = useTranslation(["household", "common"]);
  const [busy, setBusy] = useState(false);
  const name = member?.displayName ?? "";
  const remove = async () => {
    if (!member) return;
    setBusy(true);
    await onRemove(member);
    setBusy(false);
    onClose();
  };
  return (
    <Dialog open={member !== null} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent tone="danger">
        <DialogTitle className="wrap-anywhere">{t("remove.ask", { name })}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{t("remove.help", { name })}</DialogDescription>
        <DialogActions>
          <Button variant="danger" loading={busy} onClick={() => void remove()}>
            {t("remove.action")}
          </Button>
          <Button variant="link" className="justify-self-center" onClick={onClose}>
            {t("common:action.cancel")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
