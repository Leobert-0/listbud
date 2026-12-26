import { registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { err, logError, ok, type Result } from "@listbud/domain";
import { toUnsubscribe } from "../subscription";
import type { NotificationAdapter, ReminderTarget } from "./types";

/** Our own few lines in apps/web/android: NotificationSettingsPlugin.java. No Capacitor plugin opens this page. */
const NotificationSettings = registerPlugin<{ open(): Promise<void> }>("NotificationSettings");

/** Without one of our own, Android calls it "Default" in the settings of the app. */
const CHANNEL_ID = "reminders";

/** What travels with a notification. Null when it is not one of ours, such as from an older version of the app. */
function targetOf(extra: unknown): ReminderTarget | null {
  if (typeof extra !== "object" || extra === null || !("billPeriodId" in extra) || !("daysBefore" in extra))
    return null;
  const { billPeriodId, daysBefore } = extra;
  if ((typeof billPeriodId !== "string" && billPeriodId !== null) || typeof daysBefore !== "number") return null;
  return { billPeriodId, daysBefore };
}

function failed(cause: unknown, context: string): Result<never> {
  logError(context, cause);
  return err({ code: "device-unavailable", messageKey: "errors:notifications.failed", cause, context });
}

export const nativeNotifications: NotificationAdapter = {
  async permission() {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      return ok(display === "granted" || display === "denied" ? display : "ask");
    } catch (cause) {
      return failed(cause, "[device/notifications.permission]");
    }
  },
  async canNotify() {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === "granted") return ok(true);
      const asked = await LocalNotifications.requestPermissions();
      return ok(asked.display === "granted");
    } catch (cause) {
      return failed(cause, "[device/notifications.canNotify]");
    }
  },
  async replaceScheduled(reminders, channelName) {
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
      }
      if (reminders.length === 0) return ok(undefined);
      // Made again each time, because that is how its name follows the language.
      await LocalNotifications.createChannel({ id: CHANNEL_ID, name: channelName, importance: 3, vibration: true });
      await LocalNotifications.schedule({
        notifications: reminders.map(({ id, title, body, fireAt, billPeriodId, daysBefore }) => ({
          id,
          title,
          body,
          largeBody: body, // one line without it, and the names of several bills need more
          channelId: CHANNEL_ID,
          schedule: { at: fireAt, allowWhileIdle: true },
          isExactNotification: false, // the default, true, opens Android's alarm settings. See library-docs.md
          extra: { billPeriodId, daysBefore },
        })),
      });
      return ok(undefined);
    } catch (cause) {
      return failed(cause, "[device/notifications.schedule]");
    }
  },
  async clearShown(unpaidPeriodIds) {
    try {
      const shown = await LocalNotifications.getAll({ state: "TRIGGERED" });
      const ids = shown.notifications.flatMap(({ id, extra }) => {
        const periodId = targetOf(extra)?.billPeriodId;
        return periodId && !unpaidPeriodIds.has(periodId) ? [id] : [];
      });
      if (ids.length > 0) await LocalNotifications.removeDeliveredNotificationsById({ ids });
      return ok(undefined);
    } catch (cause) {
      return failed(cause, "[device/notifications.clearShown]");
    }
  },
  async openSettings() {
    try {
      await NotificationSettings.open();
      return ok(undefined);
    } catch (cause) {
      return failed(cause, "[device/notifications.openSettings]");
    }
  },
  onOpened(listener) {
    return toUnsubscribe(
      LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
        const target = targetOf(notification.extra);
        if (target) listener(target);
      }),
    );
  },
};
