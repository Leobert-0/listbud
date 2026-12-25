import { type Centavos, formatPesos, type LocalDate } from "@listbud/domain";

export const RECEIPT_WIDTH = 900;
export const RECEIPT_HEIGHT = 1200;

export type ReceiptText = { heading: string; date: LocalDate; lines: readonly string[]; total: Centavos };

const escapeXml = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** An invented receipt, drawn from the record, so the picture and the amount always agree. */
export function drawReceiptImage({ heading, date, lines, total }: ReceiptText): string {
  const rows = [heading, date, "", ...lines, "", `TOTAL  ${formatPesos(total)}`, "", "SAMPLE - NOT A REAL RECEIPT"];
  const text = rows.map((row, index) => `<text x="80" y="${140 + index * 90}">${escapeXml(row)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${RECEIPT_WIDTH}" height="${RECEIPT_HEIGHT}" viewBox="0 0 ${RECEIPT_WIDTH} ${RECEIPT_HEIGHT}"><rect width="100%" height="100%" fill="white"/><g font-family="monospace" font-size="40" fill="black">${text}</g></svg>`;
}
