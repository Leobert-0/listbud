import type { Result } from "@listbud/domain";
import type { Unsubscribe } from "../subscription";

/** "ask": Android has not decided and may still show its question. "none": nothing can be scheduled here, as in a browser. */
export type NotificationPermission = "granted" | "ask" | "denied" | "none";

/** What a tap opens. `billPeriodId` is null when the notification is about several bills. */
export type ReminderTarget = { billPeriodId: string | null; daysBefore: number };

/** The ID must be a 32-bit integer. Use the numeric key of the reminders table. */
export type PlannedReminder = ReminderTarget & { id: number; title: string; body: string; fireAt: Date };

export type NotificationAdapter = {
  /** Only looks, and never asks. */
  permission(): Promise<Result<NotificationPermission>>;
  /** Asks for permission when it has not been decided yet. */
  canNotify(): Promise<Result<boolean>>;
  /**
   * Replaces everything that is scheduled, so a paid or deleted bill can never leave a reminder behind.
   * Only call it when permission is granted: otherwise the plugin asks for it at once.
   * Android shows `channelName` in the settings of the app.
   */
  replaceScheduled(reminders: readonly PlannedReminder[], channelName: string): Promise<Result<void>>;
  /** Takes away what is showing about one bill, unless the bill still has to be paid. */
  clearShown(unpaidPeriodIds: ReadonlySet<string>): Promise<Result<void>>;
  /** Where a person can allow notifications after Android has stopped asking. */
  openSettings(): Promise<Result<void>>;
  /** Also hears the tap that started the app. */
  onOpened(listener: (target: ReminderTarget) => void): Unsubscribe;
};
