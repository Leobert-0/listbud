import type { Result } from "@homeledger/domain";
import type { Unsubscribe } from "../subscription";

/** The ID must be a 32-bit integer. Use the numeric key of the reminders table. */
export type PlannedReminder = { id: number; title: string; body: string; fireAt: Date; billPeriodId: string };

export type NotificationAdapter = {
  /** Asks for permission when it has not been decided yet. */
  canNotify(): Promise<Result<boolean>>;
  /** Replaces everything that is scheduled, so a paid or deleted bill can never leave a reminder behind. */
  replaceScheduled(reminders: readonly PlannedReminder[]): Promise<Result<void>>;
  onOpened(listener: (billPeriodId: string) => void): Unsubscribe;
};
