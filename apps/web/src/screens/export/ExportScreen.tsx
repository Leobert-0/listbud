import type { Backup } from "@listbud/domain";
import { Button, DateField, SegmentedControl } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { StackShell } from "@/layout/StackShell";
import { useCurrentMember } from "@/lib/queries";
import { useExport } from "@/lib/useExport";
import { useRestore } from "@/lib/useRestore";
import { useToday } from "@/lib/useToday";
import { RestoreDialog } from "./RestoreDialog";

type Kind = "csv" | "backup";

/** M-25 */
export function ExportScreen() {
  const { t } = useTranslation("settings");
  const today = useToday();
  const member = useCurrentMember();
  const make = useExport();
  const { choose, restore } = useRestore();
  const [kind, setKind] = useState<Kind>("csv");
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [isEmpty, setIsEmpty] = useState(false);
  const [busy, setBusy] = useState(false);
  /** It stays during the closing animation of the dialog. */
  const [backup, setBackup] = useState<Backup | null>(null);
  const [asking, setAsking] = useState(false);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    await work();
    setBusy(false);
  };
  const exportNow = () =>
    run(async () => {
      if (kind === "backup") await make.backup(today);
      else setIsEmpty(!(await make.csv({ from, to })));
    });
  const chooseBackup = async () => {
    const chosen = await choose();
    if (!chosen) return;
    setBackup(chosen);
    setAsking(true);
  };
  const change = (set: (date: string) => void) => (date: string) => {
    setIsEmpty(false);
    set(date);
  };

  return (
    <StackShell
      title={t("export.title")}
      footer={
        <ActionBand>
          <Button variant="primary" className="w-full" loading={busy} onClick={() => void exportNow()}>
            {t("export.action")}
          </Button>
        </ActionBand>
      }
    >
      <SegmentedControl<Kind>
        label={t("export.kind")}
        options={[
          { value: "csv", label: t("export.csv") },
          { value: "backup", label: t("export.backup") },
        ]}
        value={kind}
        onChange={setKind}
      />
      {kind === "csv" ? (
        <>
          <p className="text-body">{t("export.csvHelp")}</p>
          <DateField
            label={t("export.from")}
            value={from}
            today={today}
            onChange={change(setFrom)}
            quickDays={false}
            max={to}
          />
          <DateField
            label={t("export.to")}
            value={to}
            today={today}
            onChange={change(setTo)}
            quickDays={false}
            min={from}
            max={today}
            error={isEmpty ? t("export.nothing") : undefined}
          />
        </>
      ) : (
        <>
          <p className="text-body">{t("export.backupHelp")}</p>
          <p className="text-body">{t("export.backupCare")}</p>
        </>
      )}
      {member?.role === "owner" ? (
        <Button variant="link" className="justify-self-start" onClick={() => void chooseBackup()}>
          {t("export.restore")}
        </Button>
      ) : null}
      <RestoreDialog
        backup={backup}
        today={today}
        open={asking}
        busy={busy}
        onCancel={() => setAsking(false)}
        onRestore={(chosen) =>
          void run(async () => {
            await restore(chosen);
            setAsking(false);
          })
        }
      />
    </StackShell>
  );
}
