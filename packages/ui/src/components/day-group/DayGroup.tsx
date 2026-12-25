import type { Centavos, LocalDate } from "@listbud/domain";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useLanguage } from "../../lib/useLanguage";
import { ListGroup } from "../list/GroupedList";
import { Money } from "../money/Money";

type Props = { date: LocalDate; today: LocalDate; total: Centavos; children: ReactNode };

/** One day with what was spent on it. Goes inside a GroupedList. */
export function DayGroup({ date, today, total, children }: Props) {
  const { t } = useTranslation("common");
  const { addDays, formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  const title = () => {
    if (date === today) return t("day.today");
    if (date === addDays(today, -1)) return t("day.yesterday");
    // The day of the week helps to remember this year. An older day needs its year more.
    return formatLocalDate(date, language, date.slice(0, 4) === today.slice(0, 4) ? "weekday" : "long");
  };
  return (
    <ListGroup
      title={<time dateTime={date}>{title()}</time>}
      total={
        <span className="text-caption text-mute">
          <Money amount={total} />
        </span>
      }
    >
      {children}
    </ListGroup>
  );
}
