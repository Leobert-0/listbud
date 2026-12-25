const NO_BREAK_SPACE = "\u00a0";

/** Keeps "Dec 28" on one line. "Jan 4, 2027" may still break before the year, because narrow rows need it. */
export function keepDateTogether(formatted: string): string {
  return formatted.replace(/(?<!,) /g, NO_BREAK_SPACE);
}
