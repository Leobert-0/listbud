import { Button, Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle } from "@listbud/ui";
import { useBlocker } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/** Goes inside a form. Turn `when` off before leaving after a save. */
export function UnsavedChangesGuard({ when, onLeave }: { when: boolean; onLeave?: () => void }) {
  const { t } = useTranslation("common");
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: () => when,
    enableBeforeUnload: () => when,
    withResolver: true,
  });
  return (
    <Dialog open={status === "blocked"} onOpenChange={(open) => !open && reset?.()}>
      <DialogContent>
        <DialogTitle>{t("leave.title")}</DialogTitle>
        <DialogDescription>{t("leave.message")}</DialogDescription>
        <DialogActions>
          <Button variant="slate" onClick={reset}>
            {t("leave.keep")}
          </Button>
          <Button
            variant="link"
            className="justify-self-center"
            onClick={() => {
              onLeave?.();
              proceed?.();
            }}
          >
            {t("leave.leave")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
