import type { Centavos } from "@listbud/domain";

/** What is still to pay. Null while nobody knows the amount. A payment that was too large leaves nothing. */
export function balance(amountCentavos: Centavos, paidCentavos: Centavos): Centavos;
export function balance(amountCentavos: Centavos | null, paidCentavos: Centavos): Centavos | null;
export function balance(amountCentavos: Centavos | null, paidCentavos: Centavos): Centavos | null {
  return amountCentavos === null ? null : Math.max(0, amountCentavos - paidCentavos);
}
