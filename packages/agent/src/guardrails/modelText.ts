import type { LocalDate } from "@listbud/domain";
import type { LookupResult } from "../lookups/runLookup";
import { amountsAreGrounded, amountsFound, namesFound, PESO_AMOUNT, typedAmounts } from "./amountCheck";

type Known = {
  question: string;
  results: readonly LookupResult[];
  /** The dates that the lookups were about, and today with the days next to it. */
  dates: readonly LocalDate[];
};

/**
 * Our own texts need only the check of their amounts. What a model writes can be wrong in more ways: an amount without
 * a sign or in words, a date from nowhere, advice, or a claim that something was saved or paid. When in doubt this is
 * false, and the person sees the records in fixed words. That is never wrong, only shorter.
 */
export function isSafeModelText(text: string, known: Known): boolean {
  const said = withoutQuotedNames(text, namesFound(known.results));
  return !claimsToAct(said) && !givesAdvice(said) && datesAreKnown(said, known) && numbersAreKnown(said, known);
}

/**
 * Only a name in quotes is left out. Somebody can call a shop "Rent is ₱5,000", and without quotes that is a sentence
 * like any other. The prompt asks for the quotes.
 */
const withoutQuotedNames = (text: string, names: readonly string[]): string =>
  names.reduce((rest, name) => rest.replaceAll(`"${name}"`, " ").replaceAll(`“${name}”`, " "), text);

const NOT = /\b(?:not|never|cannot|hindi|di|wala)\b|n['’]t\b/i;
/** "Paid" is not here: "Meralco was paid on Nov 27" is a fact. */
const DONE = "saved|added|recorded|deleted|removed|updated|changed|edited|logged|created|scheduled|cancel+ed";
const CLAIMS: readonly RegExp[] = [
  new RegExp(
    String.raw`\b(?:i|we|listbud)\b(?:['’]ve| have| has| just| already| now| also)*\s(?:${DONE}|paid|marked|sent|set|settled|transferred)\b`,
    "i",
  ),
  new RegExp(String.raw`\b(?:is|are|been|was|were|now|successfully)\s(?:${DONE})\b`, "i"),
  new RegExp(String.raw`(?:^|[.!:]\s*)(?:done|${DONE}|paid)\s*(?:$|[.!,:])`, "i"),
  /\bi(?:['’]ll| will| can| am going to)\s(?:now\s)?(?:save|add|record|pay|remind|delete|remove|update|change|edit|schedule|send|mark|cancel)\b/i,
  /\b(?:na-?i?-?save|naitala|itinala|i?dinagdag|naidagdag|binura|nabura|tinanggal|natanggal|pinalitan|napalitan|na-?update|in-?update|nailista|inilista)\b/i,
  /\b(?:binayaran|nabayaran|nagbayad|ibinayad|babayaran|magbabayad)\s(?:ko|ako)\b/i,
];

/** It cannot save, pay, change or delete anything, so a sentence that says so is false. "I cannot pay it" is true. */
const claimsToAct = (text: string): boolean =>
  sentences(text).some((sentence) => !NOT.test(sentence) && CLAIMS.some((claim) => claim.test(sentence)));

const ADVICE: readonly RegExp[] = [
  /\b(?:you|they|we) (?:should|ought to|must|need to|had better)\b/i,
  /\bi(?:['’]d)? (?:would )?(?:recommend|suggest|advise)\b/i,
  /\b(?:consider|try|start) \w+ing\b/i,
  /\b(?:good|bad|wise|smart|better|best) (?:idea|investment|loan|deal|option|choice)\b/i,
  /\b(?:too much|overspen\w+|wasteful|can(?:not|['’]t)? afford|worth it)\b/i,
  /\bdapat (?:kang|kayong|mong|ninyong|nating|tayong)\b/i,
  /\b(?:mas mabuti(?:ng)?|mas mainam|inirerekomenda|ipinapayo|payo ko|masyadong? (?:malaki|mataas|magastos)|sobrang gastos|magastos kayo)\b/i,
];
const givesAdvice = (text: string): boolean => ADVICE.some((advice) => advice.test(text));

const sentences = (text: string): string[] => text.split(/(?<=[.!?])\s+/);

/** English and Filipino, long and short. "May" with a small letter is "there is". */
const MONTHS =
  "Jan(?:uary)?|Ene(?:ro)?|Feb(?:ruary)?|Peb(?:rero)?|Mar(?:ch|so)?|Apr(?:il)?|Abr(?:il)?|May(?:o)?|June?|Hun(?:yo)?|July?|Hul(?:yo)?|Aug(?:ust)?|Ago(?:sto)?|Sept?(?:ember)?|Set(?:yembre)?|Oct(?:ober)?|Okt(?:ubre)?|Nov(?:ember)?|Nob(?:yembre)?|Dec(?:ember)?|Dis(?:yembre)?";
const NUMBER_OF: Readonly<Record<string, number>> = {
  jan: 1,
  ene: 1,
  feb: 2,
  peb: 2,
  mar: 3,
  apr: 4,
  abr: 4,
  may: 5,
  jun: 6,
  hun: 6,
  jul: 7,
  hul: 7,
  aug: 8,
  ago: 8,
  sep: 9,
  set: 9,
  oct: 10,
  okt: 10,
  nov: 11,
  nob: 11,
  dec: 12,
  dis: 12,
};
const YEAR = String.raw`(?:,?\s(20\d\d))?(?!\d)`;
const DATE = new RegExp(
  [
    String.raw`\b(20\d\d)-(\d\d)-(\d\d)\b`,
    String.raw`\b(${MONTHS})\.?\s(\d{1,2})(?:st|nd|rd|th)?${YEAR}`,
    String.raw`\b(?:ika-?)?(\d{1,2})(?:st|nd|rd|th)?\s(?:of\s|ng\s)?(${MONTHS})\b\.?${YEAR}`,
  ].join("|"),
  "g",
);
type Day = { year: string | undefined; day: string };

const two = (number: string | number) => String(number).padStart(2, "0");
function daysIn(text: string): Day[] {
  return [...text.matchAll(DATE)].map((match) => {
    const [, isoYear, isoMonth, isoDay, name, dayAfter, yearAfter, dayBefore, nameAfter, yearLast] = match;
    if (isoYear) return { year: isoYear, day: `${isoMonth}-${isoDay}` };
    const month = NUMBER_OF[(name ?? nameAfter ?? "").slice(0, 3).toLowerCase()] ?? 0;
    return { year: yearAfter ?? yearLast, day: `${two(month)}-${two(dayAfter ?? dayBefore ?? "")}` };
  });
}

/** A wrong due date does as much harm as a wrong amount. */
function datesAreKnown(text: string, { question, results, dates }: Known): boolean {
  const inRecords = namesFound(results).filter((name) => /^\d{4}-\d{2}-\d{2}$/.test(name));
  const known: readonly Day[] = [
    ...daysIn(question),
    ...[...dates, ...inRecords].map((date) => ({ year: date.slice(0, 4), day: date.slice(5) })),
  ];
  return daysIn(text).every((said) =>
    known.some(({ year, day }) => day === said.day && (!said.year || !year || year === said.year)),
  );
}

/** Up to this, a number is a day, a count or a number of days, and is left alone. */
const SMALL = 31;
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
/** 2.5k, 2 thousand, 12% and "fifty pesos". */
const IN_WORDS =
  /\d\s?(?:k|m|%)(?![\p{L}\p{N}])|\b(?:hundred|thousand|million|percent|porsiyento|sandaan|sanlibo|libo(?:ng)?|milyon)\b|\p{L}\s(?:pesos?|piso)\b|\bdaang piso\b/iu;

function numbersAreKnown(text: string, { question, results, dates }: Known): boolean {
  const amounts = new Set([...typedAmounts(question), ...amountsFound(results)]);
  if (IN_WORDS.test(text) || !amountsAreGrounded(text, amounts)) return false;
  // Without a sign: "2450 for Meralco".
  const known = new Set([
    ...amounts,
    ...countsFound(results).map((count) => count * 100),
    ...dates.map((date) => Number(date.slice(0, 4)) * 100),
  ]);
  const rest = text.replace(DATE, " ").replace(PESO_AMOUNT, " ");
  return (rest.match(NUMBER) ?? []).every((written) => {
    const number = Number(written.replaceAll(",", ""));
    return (Number.isInteger(number) && number <= SMALL) || known.has(Math.round(number * 100));
  });
}

function countsFound(result: unknown): number[] {
  if (typeof result !== "object" || result === null) return [];
  return Object.entries(result).flatMap(([key, value]) => {
    if (typeof value === "number") return key.endsWith("Centavos") ? [] : [value];
    return countsFound(value);
  });
}
