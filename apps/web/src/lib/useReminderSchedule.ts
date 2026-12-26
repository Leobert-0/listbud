import { logError } from "@listbud/domain";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";
import { usePreferences } from "@/stores/preferences";
import { queryKeys } from "./queries";
import { reminderNotifications } from "./reminderNotifications";
import { useNotificationPermission, useReminderPlan } from "./reminderQueries";
import { useToday } from "./useToday";

const CONTEXT = "[web/useReminderSchedule]";

/** Keeps what the phone will show the same as the bills. A new plan always replaces the whole one before it. */
export function useReminderSchedule(): void {
  const { t } = useTranslation(["reminders", "home", "bills"]);
  const { notifications } = useDevice();
  const { reminders } = useRepositories();
  const plan = useReminderPlan(useToday()).data;
  const permission = useNotificationPermission().data;
  const hideAmounts = usePreferences((state) => state.hideReminderAmounts);
  const queryClient = useQueryClient();
  /** Two at the same time could leave a reminder of the older plan behind. */
  const last = useRef(Promise.resolve());

  useEffect(() => {
    // Time has passed, and somebody may have been in the settings of the phone.
    const check = () => {
      if (document.visibilityState !== "visible") return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.reminders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notificationPermission });
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [queryClient]);

  useEffect(() => {
    if (!plan || !permission) return;
    last.current = last.current.then(async () => {
      const stored = await reminders.replaceAll(plan.coming);
      if (!stored.ok) return logError(CONTEXT, stored.error);
      if (permission !== "granted") return;
      const planned = reminderNotifications({ reminders: stored.data, unpaid: plan.unpaid, hideAmounts, t });
      const scheduled = await notifications.replaceScheduled(planned, t("title"));
      if (!scheduled.ok) logError(CONTEXT, scheduled.error);
      await notifications.clearShown(new Set(plan.unpaid.map(({ period }) => period.id)));
    });
  }, [hideAmounts, notifications, permission, plan, reminders, t]);
}
