import type { Centavos } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useCountingAmount } from "../../lib/useCountingAmount";

const sizes = {
  row: "text-body font-medium text-ink",
  /** Takes the size and the colour of the sentence around it. */
  body: "",
  /** One per screen. */
  stat: "font-display text-stat-phone text-ink",
  "stat-on-dark": "font-display text-stat-phone text-on-dark",
} as const;

type Props = {
  amount: Centavos;
  size?: keyof typeof sizes;
  /** "18.4k", for chart labels. Screen readers still get the whole amount. */
  short?: boolean;
};

/** The only component that prints an amount. A large one counts to its new value. */
export function Money({ amount, size = "body", short = false }: Props) {
  const { formatPesos, formatPesosShort } = useDomainHelpers();
  const spoken = useSpokenAmount();
  const counting = useCountingAmount(amount);
  const shown = size.startsWith("stat") ? counting : amount;
  return (
    // relative keeps the hidden text inside: in a table that scrolls sideways it would widen the page.
    <span className={cn("relative whitespace-nowrap tabular", sizes[size])}>
      <span aria-hidden>{short ? formatPesosShort(shown) : formatPesos(shown)}</span>
      <span className="sr-only">{spoken(amount)}</span>
    </span>
  );
}

/** "2450 pesos and 75 centavos", because screen readers read "₱2,450.75" in many ways. */
function useSpokenAmount(): (amount: Centavos) => string {
  const { t } = useTranslation("common");
  const { splitPesos } = useDomainHelpers();
  return (amount) => {
    const parts = splitPesos(amount);
    const pesos = t("spoken.pesos", { count: parts.pesos });
    if (parts.centavos === 0) return pesos;
    const centavos = t("spoken.centavos", { count: parts.centavos });
    return parts.pesos === 0 ? centavos : t("spoken.both", { pesos, centavos });
  };
}
