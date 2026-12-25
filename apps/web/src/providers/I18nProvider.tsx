import { changeLanguage } from "@listbud/i18n";
import { type ReactNode, useEffect } from "react";
import { usePreferences } from "@/stores/preferences";

/** Follows the language in preferences. main.tsx loads the resources before the first render. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const language = usePreferences((state) => state.language);

  useEffect(() => {
    document.documentElement.lang = language;
    void changeLanguage(language);
  }, [language]);

  return children;
}
