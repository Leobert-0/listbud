import type { Bill, BillStatus, Centavos, LocalDate } from "@listbud/domain";
import { sumCentavos } from "@listbud/domain";
import { type BillSummary, balance, billSummaries } from "@listbud/ledger";
import type { AskRecords } from "../records";
import type { LookupArgs, RecordRef } from "../schemas";
import { fits, fitsCategory, isInName } from "../words";
import { MAX_LOOKUP_ROWS } from "./constants";

export type BillRow = {
  /** Of the bill period: one occurrence of the bill. */
  id: string;
  billId: string;
  name: string;
  dueOn: LocalDate;
  /** Null until the bill arrives. */
  amountCentavos: Centavos | null;
  paidCentavos: Centavos;
  leftCentavos: Centavos | null;
  paidOn: LocalDate | null;
  status: BillStatus;
  receiptIds: string[];
};
export type BillsFound = {
  name: "list_bills";
  /** Overdue first, then by due date, then what is paid with the latest first. */
  rows: BillRow[];
  /** How many there are. `rows` has the first 20. */
  count: number;
  /** Of all that are found and not paid. */
  leftCentavos: Centavos;
  /** Unpaid ones that have no amount yet, so the total leaves them out. */
  withoutAmount: number;
  records: RecordRef[];
};

export function listBills(
  { status, search, from, to }: LookupArgs<"list_bills">,
  { bills, periods, payments, receipts, categories, today }: AskRecords,
): BillsFound {
  const wanted = new Set(billsFor(search, { bills, categories }).map(({ id }) => id));
  const found = billSummaries({ bills, periods, payments, today }).filter(
    (summary) =>
      wanted.has(summary.bill.id) &&
      (status === undefined || summary.status === status) &&
      (from === undefined || summary.period.dueOn >= from) &&
      (to === undefined || summary.period.dueOn <= to),
  );
  const unpaid = found.filter((summary) => summary.status !== "paid");
  const paid = found.filter((summary) => summary.status === "paid");
  paid.sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? "") || b.period.dueOn.localeCompare(a.period.dueOn));

  const periodOfPayment = new Map(payments.map(({ id, billPeriodId }) => [id, billPeriodId]));
  const receiptsOf = (periodId: string) =>
    receipts
      .filter(({ linkedTo }) => {
        if (linkedTo?.entity === "billPeriod") return linkedTo.id === periodId;
        return linkedTo?.entity === "payment" && periodOfPayment.get(linkedTo.id) === periodId;
      })
      .map(({ id }) => id);
  const rows = [...unpaid, ...paid].slice(0, MAX_LOOKUP_ROWS).map((summary) => rowOf(summary, receiptsOf));
  return {
    name: "list_bills",
    rows,
    count: found.length,
    leftCentavos: sumCentavos(
      unpaid.map(({ period, paidCentavos }) => balance(period.amountCentavos, paidCentavos) ?? 0),
    ),
    withoutAmount: unpaid.filter(({ period }) => period.amountCentavos === null).length,
    records: rows.flatMap(({ id, receiptIds }) => [
      { entity: "billPeriods" as const, id },
      ...receiptIds.map((receiptId) => ({ entity: "receipts" as const, id: receiptId })),
    ]),
  };
}

/**
 * A bill with that name or company comes before all the bills of a category.
 * A name that has all the words comes before a shorter one: "Rent, Lola's house" is not "Rent".
 */
export function billsFor(
  search: string | undefined,
  { bills, categories }: Pick<AskRecords, "bills" | "categories">,
): readonly Bill[] {
  if (search === undefined || search.trim() === "") return bills;
  for (const isIt of [(name: string) => isInName(search, name), (name: string) => fits(name, search)]) {
    const byName = bills.filter(({ name, provider }) => isIt(name) || isIt(provider ?? ""));
    if (byName.length > 0) return byName;
  }
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  return bills.filter(({ categoryId }) => fitsCategory(categoryById.get(categoryId), search));
}

const rowOf = (
  { bill, period, paidCentavos, paidOn, status }: BillSummary,
  receiptsOf: (id: string) => string[],
): BillRow => ({
  id: period.id,
  billId: bill.id,
  name: bill.name,
  dueOn: period.dueOn,
  amountCentavos: period.amountCentavos,
  paidCentavos,
  leftCentavos: balance(period.amountCentavos, paidCentavos),
  paidOn,
  status,
  receiptIds: receiptsOf(period.id),
});
