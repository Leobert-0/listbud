import { logError } from "@listbud/domain";
import { useQueryClient } from "@tanstack/react-query";
import { useDevice } from "@/providers/DeviceProvider";
import { usePreferences } from "@/stores/preferences";
import { queryKeys } from "./queries";

/** Lets Android ask its question. What happens next follows from the answer: see useReminderSchedule(). */
export function useReminderRequest(): () => Promise<void> {
  const { notifications } = useDevice();
  const queryClient = useQueryClient();
  const setAsked = usePreferences((state) => state.setAskedForReminders);
  return async () => {
    setAsked();
    const allowed = await notifications.canNotify();
    if (!allowed.ok) logError("[web/useReminderRequest]", allowed.error);
    await queryClient.invalidateQueries({ queryKey: queryKeys.notificationPermission });
  };
}
