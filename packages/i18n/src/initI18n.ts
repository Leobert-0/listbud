import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./resources/en";
import { fil } from "./resources/fil";

export const languages = ["en", "fil"] as const;
export type Language = (typeof languages)[number];

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: typeof en;
  }
}

export async function initI18n(language: Language) {
  await i18n.use(initReactI18next).init({
    resources: { en, fil },
    lng: language,
    fallbackLng: "en",
    defaultNS: "common",
    interpolation: { escapeValue: false }, // React already escapes text
    returnNull: false,
  });
  return i18n;
}

/** Every component that shows a translation renders again. Nothing reloads. */
export async function changeLanguage(language: Language): Promise<void> {
  await i18n.changeLanguage(language);
}
