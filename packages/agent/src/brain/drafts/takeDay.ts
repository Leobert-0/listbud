import { addDays, addMonths, daysBetween, type LocalDate, localDateSchema } from "@listbud/domain";
import { firstDayOf, monthOf } from "@listbud/ledger";
import { plain } from "../../words";
import { findDates } from "../datePhrases";
import { CUT } from "./cut";

/** Null when a date was mentioned, but not one certain day: "last week", "12/01", "on Friday". */
type Day = LocalDate | null;
/** An expense was in the past. A bill is mostly ahead. */
type Looking = "back" | "ahead";
type Pattern = { pattern: RegExp; day: (match: RegExpExecArray, today: LocalDate, looking: Looking) => Day };

/** An expense that is older than this was probably typed with another month in mind. */
const LONGEST_BACK_DAYS = 180;

const monthNames = [
  "january|jan|enero|ene",
  "february|feb|pebrero|peb",
  "march|mar|marso",
  "april|apr|abril|abr",
  "may|mayo",
  "june|jun|hunyo|hun",
  "july|jul|hulyo|hul",
  "august|aug|agosto|ago",
  "september|sept|sep|setyembre|set",
  "october|oct|oktubre|okt",
  "november|nov|nobyembre|nob",
  "december|dec|disyembre|dis",
];
const MONTH = `(${monthNames.join("|")})\\.?`;
const YEAR = String.raw`(?:,?\s+(20\d\d))?`;
/** "may 28", and not "may 2,450 akong bill" or "may 50 pesos". */
const NOT_MONEY = String.raw`(?![,.]?\d|\s*(?:pesos?|piso|php)\b)`;
const ORDINAL = "(?:st|nd|rd|th)";
const pattern = (source: string) => new RegExp(String.raw`(?<![\p{L}\p{N}.,₱])(?:${source})(?!\p{L})`, "iu");

const two = (number: number | string) => String(number).padStart(2, "0");
const real = (date: string): Day => (localDateSchema.safeParse(date).success ? date : null);
const monthNumber = (name = "") => monthNames.findIndex((names) => names.split("|").includes(name.toLowerCase())) + 1;

function inMonth(month: number, day: string, year: string | undefined, today: LocalDate, looking: Looking): Day {
  if (year) return real(`${year}-${two(month)}-${two(day)}`);
  const thisYear = Number(today.slice(0, 4));
  const days = [thisYear - 1, thisYear, thisYear + 1]
    .map((each) => real(`${each}-${two(month)}-${two(day)}`))
    .filter((each) => each !== null);
  if (looking === "ahead") {
    return days.sort((a, b) => Math.abs(daysBetween(today, a)) - Math.abs(daysBetween(today, b)))[0] ?? null;
  }
  const last = days.findLast((each) => each <= today);
  return last && daysBetween(last, today) <= LONGEST_BACK_DAYS ? last : null;
}

/** "The 28th": the next one for a bill, and the last one for an expense. */
function dayOfMonth(day: string, today: LocalDate, looking: Looking): Day {
  const months = looking === "ahead" ? [0, 1, 2] : [0, -1, -2];
  return (
    months
      .map((ahead) => real(`${monthOf(addMonths(firstDayOf(monthOf(today)), ahead))}-${two(day)}`))
      .find((each) => each !== null && (looking === "ahead" ? each >= today : each <= today)) ?? null
  );
}

const written: readonly Pattern[] = [
  { pattern: pattern(String.raw`(20\d\d-\d\d-\d\d)`), day: ([, date = ""]) => real(date) },
  // Month first for some people, day first for others.
  { pattern: pattern(String.raw`\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?`), day: () => null },
  {
    pattern: pattern(String.raw`(?:(?:on|sa|noong|nung|due)\s+)?${MONTH}\s+(\d{1,2})${ORDINAL}?${YEAR}${NOT_MONEY}`),
    day: ([, month, day = "", year], today, looking) => inMonth(monthNumber(month), day, year, today, looking),
  },
  {
    pattern: pattern(
      String.raw`(?:(?:on|sa|noong|nung|due)\s+)?(?:the\s+)?(?:ika-?\s?)?(\d{1,2})${ORDINAL}?\s+(?:of\s+|ng\s+)?${MONTH}${YEAR}`,
    ),
    day: ([, day = "", month, year], today, looking) => inMonth(monthNumber(month), day, year, today, looking),
  },
  {
    pattern: pattern(String.raw`(?:in|within|(?:sa\s+)?loob\s+ng)\s+(\d{1,3})\s+(?:days?|araw)`),
    day: ([, days], today) => addDays(today, Number(days)),
  },
  { pattern: pattern(String.raw`(\d{1,3})\s+days?\s+ago`), day: ([, days], today) => addDays(today, -Number(days)) },
  { pattern: pattern(String.raw`(?:in\s+)?\d+\s+(?:weeks?|months?|years?)(?:\s+ago)?`), day: () => null },
  {
    pattern: pattern(
      String.raw`(?:(?:due|on|by|every|last|sa|noong|nung|tuwing|kada)\s+)*(?:the\s+(\d{1,2})${ORDINAL}?|(?:on|due|by|every|last)\s+(\d{1,2})${ORDINAL}|(?:ika-?\s?|a-)(\d{1,2}))${NOT_MONEY}`,
    ),
    day: ([, a, b, c], today, looking) => dayOfMonth(a ?? b ?? c ?? "", today, looking),
  },
];
/** Only for bills: "bought eggs on 20 December" is a date, "spent on 20 eggs" is not. */
const writtenForBills: readonly Pattern[] = [
  {
    pattern: pattern(
      String.raw`(?:(?:due|on|by|every|sa|tuwing|kada)\s+)+([12]?\d|3[01])${NOT_MONEY}|([12]?\d|3[01])${ORDINAL}`,
    ),
    day: ([, a, b], today) => dayOfMonth(a ?? b ?? "", today, "ahead"),
  },
];
const TODAY = pattern("kanina|kaninang (?:umaga|tanghali|hapon)|this (?:morning|afternoon|evening)|tonight");
const YESTERDAY = pattern("kagabi|last night");
const WEEKDAY = pattern(
  "(?:(?:on|last|next|this|by|sa|noong|nung) )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|miyerkules|huwebes|biyernes|sabado|linggo)",
);

export type TakenDay = {
  /** Without the words of the date. */
  rest: string;
  day: Day;
  /** False when the sentence says nothing about a date. */
  mentioned: boolean;
};

/** Takes the date out of a sentence. A day that is not certain is null, for the person to fill in. */
export function takeDay(sentence: string, today: LocalDate, looking: Looking): TakenDay {
  let rest = sentence;
  const found: Day[] = [];
  const take = ({ pattern: wanted, day }: Pattern) => {
    const match = wanted.exec(rest);
    if (!match) return;
    rest = rest.replace(match[0], CUT);
    found.push(day(match, today, looking));
  };
  for (const each of looking === "ahead" ? [...written, ...writtenForBills] : written) take(each);
  take({ pattern: TODAY, day: () => today });
  take({ pattern: YESTERDAY, day: () => addDays(today, -1) });
  const phrase = findDates(plain(rest), today);
  if (phrase) {
    const { from, to } = phrase.range(looking === "ahead" ? "around" : "back");
    take({
      pattern: pattern(phrase.words.replaceAll(" ", String.raw`\s+`)),
      day: () => (from === to ? from : null),
    });
  }
  take({ pattern: WEEKDAY, day: () => null });

  const [day = null, ...others] = found;
  const isCertain = others.length === 0 && day !== null && (looking === "ahead" || day <= today);
  return { rest, day: isCertain ? day : null, mentioned: found.length > 0 };
}
