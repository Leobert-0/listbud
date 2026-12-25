import { formatLocalDate, type LocalDate, type Month } from "@listbud/domain";
import { firstDayOf } from "@listbud/ledger";
import { usePreferences } from "@/stores/preferences";

/** "December", or "December 2025" in another year. */
export function useMonthTitle(today: LocalDate): (month: Month) => string {
  const language = usePreferences((state) => state.language);
  return (month) => {
    const name = formatLocalDate(firstDayOf(month), language, "monthLong");
    const year = month.slice(0, 4);
    return year === today.slice(0, 4) ? name : `${name} ${year}`;
  };
}
