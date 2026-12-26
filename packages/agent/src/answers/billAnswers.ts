import { daysBetween, formatPesos, type LocalDate, type Month } from "@listbud/domain";
import type { BillRow, BillsFound } from "../lookups/listBills";
import type { AskAnswer, RecordRef } from "../schemas";
import { type AnswerWords, answer, dateIn, dueWhenIn, monthIn } from "./words";

const refOf = ({ id }: BillRow): RecordRef => ({ entity: "billPeriods", id });
const isUnpaid = ({ status }: BillRow) => status !== "paid";

/** The one that a bill opens with: the oldest that is not paid, or the latest. The rows are in that order. */
function onePerBill(rows: readonly BillRow[]): BillRow[] {
  const first = new Map<string, BillRow>();
  for (const row of rows) if (!first.has(row.billId)) first.set(row.billId, row);
  return [...first.values()];
}

/** For a question about one bill. When two fit, the person chooses: Ask does not guess. */
function aboutOne(found: BillsFound, { t }: AnswerWords, say: (row: BillRow) => AskAnswer): AskAnswer {
  const [first, ...others] = onePerBill(found.rows);
  if (!first) return answer([t("answer.bills.noMatch")]);
  if (others.length === 0) return say(first);
  const all = [first, ...others];
  return answer([t("answer.bills.several", { count: all.length })], all.map(refOf));
}

export function dueSentence(row: BillRow, words: AnswerWords): string {
  const { t, today } = words;
  const { name, dueOn, status } = row;
  const date = dateIn(words, dueOn);
  if (status === "paid") return t("answer.due.paid", { name, date });
  const days = daysBetween(today, dueOn);
  if (days < 0) return t("answer.due.overdue", { name, date, count: -days });
  if (days === 0) return t("answer.due.today", { name, date });
  return t(days === 1 ? "answer.due.tomorrow" : "answer.due.on", { name, date });
}

function amountSentence({ leftCentavos, paidCentavos }: BillRow, { t }: AnswerWords): string {
  if (leftCentavos === null) return t("answer.amount.notSet");
  return t(paidCentavos > 0 ? "answer.amount.left" : "answer.amount.is", { amount: formatPesos(leftCentavos) });
}

const dueAndAmount = (row: BillRow, words: AnswerWords): string[] =>
  row.status === "paid" ? [dueSentence(row, words)] : [dueSentence(row, words), amountSentence(row, words)];

/** "What's due next?" An overdue bill comes first, and then what follows it. From all bills. */
export function dueNextAnswer(found: BillsFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  if (found.count === 0) return answer([t("answer.bills.none")]);
  const unpaid = found.rows.filter(isUnpaid);
  const [first] = unpaid;
  if (!first) return answer([t("answer.due.nothing")]);
  if (first.status === "overdue") {
    const next = unpaid.find(({ status }) => status !== "overdue");
    const after = next && t("answer.due.after", { name: next.name, date: dateIn(words, next.dueOn) });
    return answer(
      [...dueAndAmount(first, words), ...(after ? [after] : [])],
      next ? [first, next].map(refOf) : [refOf(first)],
    );
  }
  const sameDay = unpaid.filter(({ dueOn }) => dueOn === first.dueOn);
  if (sameDay.length === 1) return answer(dueAndAmount(first, words), [refOf(first)]);
  const sentence = t("answer.due.several", { count: sameDay.length, date: dateIn(words, first.dueOn) });
  return answer([sentence], sameDay.map(refOf));
}

/** "What is due this week?" From the bills of those days. */
export function dueBetweenAnswer(
  found: BillsFound,
  { from, to }: { from: LocalDate; to: LocalDate },
  words: AnswerWords,
): AskAnswer {
  const { t } = words;
  const when = dueWhenIn(words, from, to);
  const unpaid = found.rows.filter(isUnpaid);
  const [first] = unpaid;
  if (!first) return answer([t("answer.due.nothingBetween", { when })]);
  if (unpaid.length === 1) return answer(dueAndAmount(first, words), [refOf(first)]);
  const amount = formatPesos(found.leftCentavos);
  return answer(
    [t("answer.due.between", { count: unpaid.length, when, amount }), ...notCounted(found.withoutAmount, words)],
    unpaid.map(refOf),
  );
}

/** "When is my electricity bill due?" */
export const dueDateAnswer = (found: BillsFound, words: AnswerWords): AskAnswer =>
  aboutOne(found, words, (row) => answer(dueAndAmount(row, words), [refOf(row)]));

/** "How much is the water bill?" */
export const amountDueAnswer = (found: BillsFound, words: AnswerWords): AskAnswer =>
  aboutOne(found, words, (row) => {
    const { t } = words;
    const { name, amountCentavos, leftCentavos, paidCentavos, status } = row;
    const date = dateIn(words, row.dueOn);
    const sentence = () => {
      if (amountCentavos === null || leftCentavos === null) return t("answer.amount.nameNotSet", { name, date });
      if (status === "paid") return t("answer.amount.namePaid", { name, amount: formatPesos(amountCentavos) });
      const amount = formatPesos(leftCentavos);
      return t(paidCentavos > 0 ? "answer.amount.nameLeft" : "answer.amount.nameIs", { name, amount, date });
    };
    return answer([sentence()], [refOf(row)]);
  });

/** "What's overdue?" From the overdue bills only. */
export function overdueAnswer({ rows, count, leftCentavos, withoutAmount }: BillsFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  const [first] = rows;
  if (!first) return answer([t("answer.overdue.nothing")]);
  if (count === 1) return answer(dueAndAmount(first, words), [refOf(first)]);
  return answer(
    [t("answer.overdue.several", { count, amount: formatPesos(leftCentavos) }), ...notCounted(withoutAmount, words)],
    rows.map(refOf),
  );
}

/** "How much do we still need to pay this month?" */
export function toPayAnswer(found: BillsFound, month: Month, words: AnswerWords): AskAnswer {
  const { t } = words;
  const { leftCentavos, withoutAmount } = found;
  const records = found.rows.filter(isUnpaid).map(refOf);
  const name = monthIn(words, month);
  if (leftCentavos > 0) {
    const sentence = t("answer.toPay.left", { amount: formatPesos(leftCentavos), month: name });
    return answer([sentence, ...notCounted(withoutAmount, words)], records);
  }
  if (withoutAmount > 0) return answer([t("answer.toPay.notSet", { count: withoutAmount, month: name })], records);
  return answer([t("answer.toPay.nothing", { month: name })]);
}

const notCounted = (count: number, { t }: AnswerWords): string[] =>
  count > 0 ? [t("answer.amount.notCounted", { count })] : [];

/** "When did we last pay Meralco?" A part of a bill counts too. */
export function lastPaidAnswer(found: BillsFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  const [any] = found.rows;
  if (!any) return answer([t("answer.bills.noMatch")]);
  const [last] = found.rows
    .filter(({ paidOn }) => paidOn !== null)
    .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""));
  if (!last?.paidOn) {
    const oneBill = onePerBill(found.rows).length === 1;
    return answer([oneBill ? t("answer.lastPaid.never", { name: any.name }) : t("answer.lastPaid.none")]);
  }
  const sentence = t("answer.lastPaid.on", {
    name: last.name,
    date: dateIn(words, last.paidOn),
    amount: formatPesos(last.paidCentavos),
    due: dateIn(words, last.dueOn),
  });
  return answer([sentence], [refOf(last)]);
}

/** "Show the receipt for the internet bill." The latest due date that has one. */
export function receiptAnswer(found: BillsFound, words: AnswerWords): AskAnswer {
  const { t } = words;
  const [any] = found.rows;
  if (!any) return answer([t("answer.bills.noMatch")]);
  const withReceipt = found.rows.filter(({ receiptIds }) => receiptIds.length > 0);
  const [latest] = withReceipt.sort((a, b) => b.dueOn.localeCompare(a.dueOn));
  const bills = onePerBill(withReceipt);
  if (!latest) {
    const all = onePerBill(found.rows);
    if (all.length > 1) return aboutOne(found, words, () => answer([t("answer.records")]));
    return answer([t("answer.receipt.none", { name: any.name })], [refOf(any)]);
  }
  if (bills.length > 1) return answer([t("answer.bills.several", { count: bills.length })], bills.map(refOf));
  const count = latest.receiptIds.length;
  return answer(
    [
      t(count === 1 ? "answer.receipt.one" : "answer.receipt.several", {
        name: latest.name,
        date: dateIn(words, latest.dueOn),
        count,
      }),
    ],
    latest.receiptIds.map((id) => ({ entity: "receipts", id })),
  );
}
