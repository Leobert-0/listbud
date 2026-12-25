import { LocalNotifications } from "@capacitor/local-notifications";
import { err, logError, ok, type Result } from "@listbud/domain";
import { toUnsubscribe } from "../subscription";
import type { NotificationAdapter } from "./types";

function failed(cause: unknown, context: string): Result<never> {
  logError(context, cause);
  return err({ code: "device-unavailable", messageKey: "errors:notifications.failed", cause, context });
}

export const nativeNotifications: NotificationAdapter = {
  async canNotify() {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === "granted") return ok(true);
      const asked = await LocalNotifications.requestPermissions();
      return ok(asked.display === "granted");
    } catch (cause) {
      return failed(cause, "[device/notifications.permission]");
    }
  },
  async replaceScheduled(reminders) {
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
      }
      if (reminders.length === 0) return ok(undefined);
      await LocalNotifications.schedule({
        notifications: reminders.map((reminder) => ({
          id: reminder.id,
          title: reminder.title,
          body: reminder.body,
          schedule: { at: reminder.fireAt, allowWhileIdle: true },
          isExactNotification: false, // the default, true, opens Android's alarm settings. See library-docs.md
          extra: { billPeriodId: reminder.billPeriodId },
        })),
      });
      return ok(undefined);
    } catch (cause) {
      return failed(cause, "[device/notifications.schedule]");
    }
  },
  onOpened(listener) {
    return toUnsubscribe(
      LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
        const extra: unknown = notification.extra;
        if (typeof extra !== "object" || extra === null || !("billPeriodId" in extra)) return;
        listener(String(extra.billPeriodId));
      }),
    );
  },
};
