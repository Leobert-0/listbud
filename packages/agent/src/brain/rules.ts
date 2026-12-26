import type { QuestionIntent } from "./intents";

type Rule = {
  intent: QuestionIntent;
  /** The rule fits when every group of one line is in the question. "a|b" is either of them. */
  lines: readonly (readonly string[])[];
  /** More words that belong to this kind of question. */
  also?: string;
  /** What the question must be about. "none": it may not name anything. */
  about: "bill" | "expense" | "category" | "none";
  /** Only with dates, or only without. Either is fine when it is left out. */
  dates?: "needed" | "none";
};

const HOW_MUCH = "how much|magkano|magkanong";
const WHEN = "when|kailan|kelan";
const PAID = "paid|pay|payment|bayad|binayaran|nabayaran|nagbayad|nakabayad|pagbayad|binayad|ibinayad|naibayad";
const TO_PAY = "pay|owe|due|payable|bayaran|babayaran|bayarin|bayad|magbayad";
const LAST = "last|latest|huli|huling|pinakahuli|pinakahuling";
const LEFT = "left|remaining|balance|natitira|natitirang|natira|tira|kulang|kulangan";
const NEED = "need|needs|must|should|still|kailangan|kailangang|dapat|pang";
const SPENT =
  "spend|spent|spending|expense|expenses|gastos|nagastos|nagastusan|ginastos|gumastos|gastusin|nagasta|magastos";

/** The first one that fits is used, so a rule with a clearer sign comes before a wider one. */
export const rules: readonly Rule[] = [
  {
    intent: "find-receipt",
    about: "bill",
    lines: [["receipt|receipts|resibo|resibong"]],
    also: `show|see|find|where|open|get|photo|picture|ipakita|patingin|hanapin|nasaan|saan|buksan|litrato|${LAST}`,
  },
  {
    intent: "budget-left",
    about: "category",
    lines: [["budget|budgets|badyet"]],
    also: `${HOW_MUCH}|${LEFT}|${SPENT}`,
  },
  { intent: "budget-left", about: "none", lines: [["budget|budgets|badyet"]], also: `${HOW_MUCH}|${LEFT}|${SPENT}` },
  { intent: "budget-left", about: "expense", lines: [[LEFT]], also: `${HOW_MUCH}|spend` },
  {
    intent: "last-bought",
    about: "expense",
    lines: [[LAST, "buy|bought|bumili|binili|nakabili|bili|purchase"]],
    also: WHEN,
  },
  { intent: "last-paid", about: "bill", lines: [[LAST, PAID]], also: `${WHEN}|${HOW_MUCH}` },
  { intent: "last-paid", about: "none", lines: [[LAST, PAID]], also: WHEN, dates: "none" },
  {
    intent: "spent-category",
    about: "category",
    lines: [[SPENT], [HOW_MUCH, "paid|binayad|ibinayad|naibayad|nabayaran|binayaran"], ["how much did", "pay"]],
    also: HOW_MUCH,
  },
  {
    intent: "spent",
    about: "none",
    lines: [[SPENT], [HOW_MUCH, "paid|binayad|ibinayad|naibayad|nabayaran|binayaran"], ["how much did", "pay"]],
    also: HOW_MUCH,
  },
  {
    intent: "last-paid",
    about: "bill",
    lines: [["did|have|is|na", "paid|pay|bayad|nabayaran|binayaran|nagbayad"]],
  },
  { intent: "due-date", about: "bill", lines: [["overdue|past due|late|lagpas|atrasado"]], also: "due" },
  { intent: "overdue", about: "none", lines: [["overdue|past due|late|lagpas|atrasado"]], also: "due", dates: "none" },
  {
    intent: "amount-due",
    about: "bill",
    lines: [[HOW_MUCH], ["amount|halaga"], [LEFT]],
    also: `${TO_PAY}|${NEED}|${LEFT}|next|susunod`,
  },
  {
    intent: "due-date",
    about: "bill",
    lines: [[WHEN], ["due|deadline|bayaran|babayaran"]],
    also: `${TO_PAY}|${NEED}|date|araw|petsa|next|susunod`,
  },
  {
    intent: "to-pay",
    about: "none",
    lines: [
      [HOW_MUCH, `${TO_PAY}|${LEFT}`],
      [LEFT, TO_PAY],
    ],
    also: `${NEED}|${LEFT}`,
  },
  {
    intent: "due-between",
    about: "none",
    lines: [[TO_PAY], ["bill|bills"]],
    also: NEED,
    dates: "needed",
  },
  {
    intent: "due-next",
    about: "none",
    lines: [["next|susunod|upcoming|paparating|soon|malapit"], ["due"]],
    also: `${WHEN}|${TO_PAY}|${NEED}`,
    dates: "none",
  },
];
