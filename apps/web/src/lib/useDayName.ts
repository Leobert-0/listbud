import { daysBetween, formatLocalDate, type LocalDate } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";
import { useToday } from "./useToday";

/** "Today", "Yesterday" or "Dec 24", inside a sentence. On its own, a date is a DateText. */
export function useDayName(): (date: LocalDate) => string {
  const { t } = useTranslation("common");
  const language = usePreferences((state) => state.language);
  const today = useToday();
  return (date) => {
    const days = daysBetween(date, today);
    if (days === 0) return t("day.today");
    if (days === 1) return t("day.yesterday");
    return formatLocalDate(date, language, date.slice(0, 4) === today.slice(0, 4) ? "short" : "long");
  };
}
