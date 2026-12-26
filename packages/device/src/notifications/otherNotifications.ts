import { err, ok } from "@listbud/domain";
import type { NotificationAdapter, NotificationPermission, PlannedReminder, ReminderTarget } from "./types";

/** A closed web page cannot show a scheduled notification, so the browser shows reminders inside the app. */
export const webNotifications: NotificationAdapter = {
  permission: async () => ok("none"),
  canNotify: async () => ok(false),
  replaceScheduled: async () =>
    err({
      code: "device-unavailable",
      messageKey: "errors:notifications.browser",
      context: "[device/notifications.schedule]",
    }),
  clearShown: async () => ok(undefined),
  openSettings: async () => ok(undefined),
  onOpened: () => () => undefined,
};

export type MockNotifications = NotificationAdapter & {
  scheduled(): readonly PlannedReminder[];
  /** Taps a notification. */
  open(target: ReminderTarget): void;
  /** How many times the settings of the phone were opened. */
  timesInSettings(): number;
  /** What a person does in the settings of the phone. */
  setPermission(permission: NotificationPermission): void;
};

/** `answer` is what the person says when Android asks. */
export function createMockNotifications(
  permission: NotificationPermission = "granted",
  answer: "granted" | "denied" = "granted",
): MockNotifications {
  let current = permission;
  let scheduled: readonly PlannedReminder[] = [];
  let inSettings = 0;
  const listeners = new Set<(target: ReminderTarget) => void>();
  return {
    permission: async () => ok(current),
    canNotify: async () => {
      if (current === "ask") current = answer;
      return ok(current === "granted");
    },
    replaceScheduled: async (reminders) => {
      scheduled = [...reminders];
      return ok(undefined);
    },
    clearShown: async () => ok(undefined),
    openSettings: async () => {
      inSettings += 1;
      return ok(undefined);
    },
    onOpened(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    scheduled: () => scheduled,
    timesInSettings: () => inSettings,
    open(target) {
      for (const listener of listeners) listener(target);
    },
    setPermission(next) {
      current = next;
    },
  };
}
