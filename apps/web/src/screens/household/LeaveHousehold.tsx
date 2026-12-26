import type { Household } from "@listbud/domain";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogDescription,
  DialogTitle,
  SectionHeading,
} from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useGoAway } from "@/lib/memberActions";
import { useSyncProgress } from "@/lib/syncQueries";

export function LeaveHousehold({ household, isOnlyOwner }: { household: Household; isOnlyOwner: boolean }) {
  const { t } = useTranslation(["household", "common", "errors"]);
  const { busy, error, go } = useGoAway("leave");
  const progress = useSyncProgress();
  const waiting = progress ? progress.records + progress.photos : 0;
  const [asking, setAsking] = useState(false);
  return (
    <section className="grid justify-items-start gap-3">
      <SectionHeading title={t("leave.title")} />
      <p className="text-body text-ink-muted">{isOnlyOwner ? t("errors:household.needsOwner") : t("leave.help")}</p>
      {isOnlyOwner ? null : (
        <Button variant="danger" onClick={() => setAsking(true)}>
          {t("leave.action")}
        </Button>
      )}
      <Dialog open={asking} onOpenChange={(next) => !busy && setAsking(next)}>
        <DialogContent tone="danger">
          <DialogTitle className="wrap-anywhere">{t("leave.ask", { household: household.name })}</DialogTitle>
          <DialogDescription>{t("leave.help")}</DialogDescription>
          {waiting > 0 ? <p className="text-body">{t("leave.waiting", { count: waiting })}</p> : null}
          <FormError error={error} />
          <DialogActions>
            <Button variant="danger" loading={busy} onClick={() => void go()}>
              {t("leave.action")}
            </Button>
            <Button variant="link" className="justify-self-center" onClick={() => setAsking(false)}>
              {t("common:action.cancel")}
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </section>
  );
}
