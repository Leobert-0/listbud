import { Button, Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle, toast } from "@listbud/ui";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNotificationPermission, useReminderPlan } from "@/lib/reminderQueries";
import { useReminderRequest } from "@/lib/useReminderRequest";
import { useToday } from "@/lib/useToday";
import { usePreferences } from "@/stores/preferences";

/**
 * Says why before Android asks, once, when there is the first bill to be reminded of. Android stops asking after two
 * refusals, so its question must not come as a surprise.
 */
export function ReminderRequest() {
  const { t } = useTranslation("reminders");
  const asked = usePreferences((state) => state.askedForReminders);
  const setAsked = usePreferences((state) => state.setAskedForReminders);
  const permission = useNotificationPermission().data;
  const plan = useReminderPlan(useToday()).data;
  const request = useReminderRequest();
  const open = !asked && permission === "ask" && plan !== undefined && plan.coming.length > 0;
  useEffect(() => {
    // With larger text, "Bill saved" would lie over the last button.
    if (open) toast.dismiss();
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && setAsked()}>
      <DialogContent>
        <DialogTitle>{t("request.title")}</DialogTitle>
        <DialogDescription>{t("request.message")}</DialogDescription>
        <DialogActions>
          <Button variant="slate" onClick={() => void request()}>
            {t("request.allow")}
          </Button>
          <Button variant="link" className="justify-self-center" onClick={setAsked}>
            {t("request.later")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
