import { useTranslation } from "react-i18next";

export function useLanguage(): "en" | "fil" {
  return useTranslation().i18n.language === "fil" ? "fil" : "en";
}
