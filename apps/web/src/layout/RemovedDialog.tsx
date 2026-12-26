import { Button, Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useGoAway } from "@/lib/memberActions";
import { useHousehold } from "@/lib/queries";
import { useSyncProgress } from "@/lib/syncQueries";
import { FormError } from "./FormError";

/** An owner removed this person. There is one way on: the records of the household go from this device. */
export function RemovedDialog() {
  const { t } = useTranslation("household");
  const progress = useSyncProgress();
  const household = useHousehold();
  const { busy, error, go } = useGoAway("acceptRemoval");
  const waiting = progress ? progress.records + progress.photos : 0;
  return (
    <Dialog open={progress?.removed ?? false}>
      <DialogContent tone="danger" onEscapeKeyDown={(event) => event.preventDefault()}>
        <DialogTitle className="wrap-anywhere">
          {t("removed.title", { household: household.data?.name ?? t("title") })}
        </DialogTitle>
        <DialogDescription>{t("removed.help")}</DialogDescription>
        {waiting > 0 ? <p className="text-body">{t("removed.waiting", { count: waiting })}</p> : null}
        <FormError error={error} />
        <DialogActions>
          <Button variant="slate" loading={busy} onClick={() => void go()}>
            {t("removed.action")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
