import { formatLocalDate, type LocalDate } from "@listbud/domain";
import { keepDateTogether } from "@listbud/ui";
import { usePreferences } from "@/stores/preferences";

/** "Dec 28", with the year when it is another one. For a date inside a sentence; DateText is for a date by itself. */
export function useShortDate(today: LocalDate): (date: LocalDate) => string {
  const language = usePreferences((state) => state.language);
  return (date) =>
    keepDateTogether(formatLocalDate(date, language, date.slice(0, 4) === today.slice(0, 4) ? "short" : "long"));
}
