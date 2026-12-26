import type { LocalDate } from "@listbud/domain";

export const HOUSEHOLD_ID = sampleId("H", 1);
export const LIZA = "00000000-0000-4000-8000-000000000001";
export const MARCO = "00000000-0000-4000-8000-000000000002";
export const NENA = "00000000-0000-4000-8000-000000000003";

/** Looks like a ULID and passes as one, but is the same in every run. */
export function sampleId(kind: "H" | "B" | "P" | "E" | "R" | "G" | "C", index: number): string {
  return `01SAMP${kind}${String(index).padStart(19, "0")}`;
}

/** Morning in Manila on that day. */
export function momentOn(date: LocalDate): string {
  return `${date}T00:30:00.000Z`;
}

export function syncedOn(date: LocalDate) {
  return { householdId: HOUSEHOLD_ID, rev: 0, updatedAt: momentOn(date), deletedAt: null };
}
