import { type BillStatus, type Centavos, daysBetween, type LocalDate } from "@listbud/domain";

export const DUE_SOON_DAYS = 7;

export type BillStatusInput = {
  dueOn: LocalDate;
  amountCentavos: Centavos | null; // null until the bill arrives
  paidCentavos: Centavos;
  today: LocalDate;
};

export function billStatus({ dueOn, amountCentavos, paidCentavos, today }: BillStatusInput): BillStatus {
  if (amountCentavos !== null && paidCentavos >= amountCentavos) return "paid";
  const daysLeft = daysBetween(today, dueOn);
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= DUE_SOON_DAYS) return "due-soon";
  return "upcoming";
}
