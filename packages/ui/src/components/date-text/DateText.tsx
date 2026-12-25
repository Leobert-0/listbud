import type { LocalDate } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { keepDateTogether } from "../../lib/keepDateTogether";
import { useLanguage } from "../../lib/useLanguage";

/** From this many days on, a date is clearer than a number of days. */
const WORDS_UNTIL_DAYS = 7;

type Props = {
  date: LocalDate;
  today: LocalDate;
  /**
   * relative: Today, Tomorrow, In 3 days, then like short. For a bill that is late, use the status words instead.
   * short: Dec 28, and the year when it is not this year.
   * long: Dec 28, 2026.
   */
  style?: "relative" | "short" | "long";
};

export function DateText({ date, today, style = "relative" }: Props) {
  const { t } = useTranslation("common");
  const { daysBetween, formatLocalDate } = useDomainHelpers();
  const language = useLanguage();

  const words = () => {
    const days = daysBetween(today, date);
    if (days === 0) return t("day.today");
    if (days === 1) return t("day.tomorrow");
    if (days === -1) return t("day.yesterday");
    return days > 1 && days < WORDS_UNTIL_DAYS ? t("day.ahead", { count: days }) : null;
  };
  const inWords = style === "relative" ? words() : null;
  const sameYear = date.slice(0, 4) === today.slice(0, 4);

  return (
    <time dateTime={date} className="tabular">
      {inWords ?? keepDateTogether(formatLocalDate(date, language, style !== "long" && sameYear ? "short" : "long"))}
    </time>
  );
}
