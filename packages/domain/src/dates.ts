import { z } from "zod";
import { message } from "./message";

/** A calendar date with no time and no zone: "2026-12-28". Compares correctly as a string. */
export type LocalDate = string;

const DAY_MS = 86_400_000;
const toUtc = (date: LocalDate): Date => new Date(`${date}T00:00:00Z`);
const fromUtc = (date: Date): LocalDate => date.toISOString().slice(0, 10);

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromUtc(new Date(toUtc(date).getTime() + days * DAY_MS));
}

/** Adds months and clamps to the last day when the target month is shorter. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const start = toUtc(date);
  const target = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return fromUtc(target);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

/** Today in the Philippines, whatever zone the phone or the test machine is set to. */
export function todayInManila(now: Date): LocalDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(now);
}

/** A time on the clock: "09:00". */
export type ClockTime = string;
export const clockTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** The moment when a clock in the Philippines shows this. There is no summer time, so it is always 8 hours ahead. */
export function momentInManila(date: LocalDate, time: ClockTime): string {
  return new Date(`${date}T${time}:00+08:00`).toISOString();
}

/** "9:00 AM" */
export function formatClockTime(time: ClockTime, language: keyof typeof locales): string {
  return new Intl.DateTimeFormat(locales[language], { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    .format(new Date(`1970-01-01T${time}:00Z`))
    .toUpperCase(); // the Philippine locale writes "am"
}

export const localDateSchema = z.iso.date(message("errors:date.invalid"));

/** A calendar month: "2026-12". */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, message("errors:month.invalid"));
export type Month = z.infer<typeof monthSchema>;

const dateStyles = {
  /** Dec 28, 2026 */
  long: { year: "numeric", month: "short", day: "numeric" },
  /** Dec 28 */
  short: { month: "short", day: "numeric" },
  /** Mon, Dec 28 */
  weekday: { weekday: "short", month: "short", day: "numeric" },
  /** Dec */
  monthShort: { month: "short" },
  /** December */
  monthLong: { month: "long" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof dateStyles;
const locales = { en: "en-PH", fil: "fil-PH" } as const;

/** UTC on both sides, so the day never moves. */
export function formatLocalDate(date: LocalDate, language: keyof typeof locales, style: DateStyle = "long"): string {
  return new Intl.DateTimeFormat(locales[language], { ...dateStyles[style], timeZone: "UTC" }).format(toUtc(date));
}
