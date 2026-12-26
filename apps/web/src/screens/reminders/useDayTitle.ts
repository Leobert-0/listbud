import { addDays, formatLocalDate, type LocalDate } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

/** "Today", "Tomorrow", then "Mon, Dec 28". With the year when it is another one. */
export function useDayTitle(today: LocalDate): (day: LocalDate) => string {
  const { t } = useTranslation("common");
  const language = usePreferences((state) => state.language);
  return (day) => {
    if (day === today) return t("day.today");
    if (day === addDays(today, 1)) return t("day.tomorrow");
    return formatLocalDate(day, language, day.slice(0, 4) === today.slice(0, 4) ? "weekday" : "long");
  };
}
