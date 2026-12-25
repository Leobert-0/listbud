import type { LocalDate } from "@listbud/domain";
import type { DateRange } from "./repositories";

export function isInRange(date: LocalDate, { from, to }: Partial<DateRange> = {}): boolean {
  return (from === undefined || date >= from) && (to === undefined || date <= to);
}

/** For lists that show the newest first. IDs break a tie, because a newer ID sorts later. */
export function newestFirst<T extends { id: string }>(dateOf: (record: T) => string) {
  return (a: T, b: T): number => dateOf(b).localeCompare(dateOf(a)) || b.id.localeCompare(a.id);
}
