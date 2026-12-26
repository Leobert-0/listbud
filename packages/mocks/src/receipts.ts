import type { Bill, BillPeriod, Expense, LocalDate, Payment, Receipt, ReceiptLink } from "@listbud/domain";
import { drawReceiptImage, RECEIPT_HEIGHT, RECEIPT_WIDTH, type ReceiptText } from "./receiptImage";
import { momentOn, sampleId, syncedOn } from "./records";

/** The picture is SVG text. Put it in the file store under the receipt's ID. */
export type SampleReceiptImage = { receiptId: string; svg: string };

type Source = { kind: Receipt["kind"]; linkedTo: ReceiptLink | null; takenOn: LocalDate; text: ReceiptText };
type Records = { bills: Bill[]; billPeriods: BillPeriod[]; payments: Payment[]; expenses: Expense[]; today: LocalDate };

/** 12 in all: 4 paper bills, 3 proofs of payment, 4 purchases, and 1 that nobody has linked. */
export function createSampleReceipts(records: Records): { receipts: Receipt[]; receiptImages: SampleReceiptImage[] } {
  const sources = [
    ...paperBills(records).slice(0, 4),
    ...proofsOfPayment(records).slice(0, 3),
    ...purchases(records).slice(0, 4),
    unlinked(records.today),
  ];
  const receipts: Receipt[] = [];
  const receiptImages: SampleReceiptImage[] = [];
  sources.forEach(({ kind, linkedTo, takenOn, text }, index) => {
    const id = sampleId("R", index + 1);
    const svg = drawReceiptImage(text);
    receiptImages.push({ receiptId: id, svg });
    receipts.push({
      id,
      kind,
      linkedTo,
      mimeType: "image/jpeg", // what a real photo has. Only sample pictures are SVG
      width: RECEIPT_WIDTH,
      height: RECEIPT_HEIGHT,
      sizeBytes: svg.length,
      capturedAt: momentOn(takenOn),
      uploadStatus: "local",
      ...syncedOn(takenOn),
    });
  });
  return { receipts, receiptImages };
}

/** Bills that show usage come on paper: the latest of electricity and water. */
function paperBills({ bills, billPeriods, today }: Records): Source[] {
  const latest = bills.flatMap(({ id }) => billPeriods.filter(({ billId }) => billId === id).slice(-3));
  return latest.flatMap(({ id, billId, dueOn, amountCentavos, usage, updatedAt }) => {
    const bill = bills.find((candidate) => candidate.id === billId);
    if (!bill || !usage || amountCentavos === null) return [];
    const arrivedOn = updatedAt.slice(0, 10);
    const lines = [bill.name, `Used ${usage.quantity} ${usage.unit}`, `Due ${dueOn}`];
    return {
      kind: "bill",
      linkedTo: { entity: "billPeriod", id },
      takenOn: arrivedOn < today ? arrivedOn : today,
      text: { heading: bill.provider ?? bill.name, date: arrivedOn, lines, total: amountCentavos },
    };
  });
}

/** School fees are paid in parts, and each part has its own proof. */
function proofsOfPayment({ bills, payments }: Records): Source[] {
  const schoolFees = bills.find(({ categoryId }) => categoryId === "tuition");
  return payments
    .filter(({ billPeriodId }) => schoolFees && billPeriodId.startsWith(schoolFees.id))
    .reverse()
    .map(({ id, paidOn, amountCentavos }) => ({
      kind: "payment",
      linkedTo: { entity: "payment", id },
      takenOn: paidOn,
      text: { heading: "OFFICIAL RECEIPT", date: paidOn, lines: ["School fees"], total: amountCentavos },
    }));
}

function purchases({ expenses }: Records): Source[] {
  return expenses
    .filter(({ categoryId }) => categoryId === "groceries")
    .map(({ id, spentOn, merchant, amountCentavos }) => ({
      kind: "purchase",
      linkedTo: { entity: "expense", id },
      takenOn: spentOn,
      text: { heading: merchant, date: spentOn, lines: ["Groceries"], total: amountCentavos },
    }));
}

function unlinked(today: LocalDate): Source {
  return {
    kind: "purchase",
    linkedTo: null,
    takenOn: today,
    text: { heading: "Tibay Hardware", date: today, lines: ["Light bulb", "Extension cord"], total: 465_00 },
  };
}
