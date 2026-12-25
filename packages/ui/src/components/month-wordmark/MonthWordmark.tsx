import type { LocalDate } from "@listbud/domain";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useLanguage } from "../../lib/useLanguage";

type Props = {
  /** Any day of the month. */
  month: LocalDate;
  /** short is the first three letters, for a phone. full is for wide screens. */
  variant?: "short" | "full";
};

/** Closes Home and Reports. The month is already in a heading, so screen readers skip it. */
export function MonthWordmark({ month, variant = "short" }: Props) {
  const { formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  return (
    <p aria-hidden className="hl-month-wordmark select-none">
      {formatLocalDate(month, language, variant === "short" ? "monthShort" : "monthLong")}
    </p>
  );
}
