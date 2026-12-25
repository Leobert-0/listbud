import type { Frequency } from "./bill/schema";
import { log } from "./log";
import type { PaymentMethod } from "./payment/schema";
import type { EntityName } from "./synced";

/** The only events. Add a new one to project-overview.md and code-standards.md first. */
export type AnalyticsEvents = {
  bill_saved: { isNew: boolean; frequency: Frequency; hasPhoto: boolean };
  payment_recorded: { method: PaymentMethod; coversBalance: boolean };
  expense_saved: { isNew: boolean; hasPhoto: boolean; source: "form" | "receipt" | "ask" };
  receipt_saved: { source: "camera" | "gallery"; linked: boolean };
  reminder_opened: { daysBefore: number };
  ask_answered: { brain: "local" | "remote"; intent: string; hasDraft: boolean };
  sync_finished: { pushed: number; pulled: number; failed: number; durationMs: number };
  sync_conflict: { entity: EntityName };
  export_created: { kind: "csv" | "backup" };
};

/** Writes to the debug log on this device. Nothing is sent anywhere. */
export function track<Name extends keyof AnalyticsEvents>(name: Name, properties: AnalyticsEvents[Name]): void {
  log(`[event/${name}]`, properties);
}
