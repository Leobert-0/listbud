import { type Backup, type LocalDate, todayInManila } from "@listbud/domain";
import {
  Button,
  DateText,
  DetailRow,
  Dialog,
  DialogActions,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@listbud/ui";
import { useTranslation } from "react-i18next";

type Props = {
  /** Null before a file was chosen. */
  backup: Backup | null;
  today: LocalDate;
  open: boolean;
  busy: boolean;
  onCancel: () => void;
  onRestore: (backup: Backup) => void;
};

/** What is in the file, so that nobody restores the wrong one. */
export function RestoreDialog({ backup, today, open, busy, onCancel, onRestore }: Props) {
  const { t } = useTranslation(["settings", "nav", "common"]);
  if (!backup) return null;
  const { bills, payments, expenses } = backup.records;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onCancel()}>
      <DialogContent>
        <DialogTitle>{t("export.ask", { name: backup.household.name })}</DialogTitle>
        <DialogDescription>{t("export.askHelp")}</DialogDescription>
        <dl>
          <DetailRow label={t("export.madeOn")}>
            <DateText date={todayInManila(new Date(backup.createdAt))} today={today} />
          </DetailRow>
          <DetailRow label={t("nav:bills")}>{bills.length}</DetailRow>
          <DetailRow label={t("export.payments")}>{payments.length}</DetailRow>
          <DetailRow label={t("nav:expenses")}>{expenses.length}</DetailRow>
        </dl>
        <DialogActions>
          <Button variant="slate" loading={busy} onClick={() => onRestore(backup)}>
            {t("export.restore")}
          </Button>
          <Button variant="link" className="justify-self-center" onClick={onCancel}>
            {t("common:action.cancel")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
