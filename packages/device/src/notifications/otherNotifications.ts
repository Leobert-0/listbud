import { err, ok } from "@homeledger/domain";
import type { NotificationAdapter, PlannedReminder } from "./types";

/** A closed web page cannot show a scheduled notification, so the browser shows reminders inside the app. */
export const webNotifications: NotificationAdapter = {
  canNotify: async () => ok(false),
  replaceScheduled: async () =>
    err({
      code: "device-unavailable",
      messageKey: "errors:notifications.browser",
      context: "[device/notifications.schedule]",
    }),
  onOpened: () => () => undefined,
};

export type MockNotifications = NotificationAdapter & { scheduled(): readonly PlannedReminder[] };

export function createMockNotifications(): MockNotifications {
  let scheduled: readonly PlannedReminder[] = [];
  return {
    canNotify: async () => ok(true),
    replaceScheduled: async (reminders) => {
      scheduled = [...reminders];
      return ok(undefined);
    },
    onOpened: () => () => undefined,
    scheduled: () => scheduled,
  };
}
