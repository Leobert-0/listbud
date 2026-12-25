import { type BillStatus, formatLocalDate, formatPesos } from "@listbud/domain";
import { languages } from "@listbud/i18n";
import { builtInCategories } from "@listbud/ledger";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

const statuses: readonly BillStatus[] = ["paid", "upcoming", "due-soon", "overdue"];

/** For developers. It shows one of each kind of text: labels, plurals, dates, amounts and errors. */
export function LanguageScreen() {
  const { t } = useTranslation(["settings", "common", "bills", "categories", "errors"]);
  const language = usePreferences((state) => state.language);
  const setLanguage = usePreferences((state) => state.setLanguage);

  const samples = [
    ...statuses.map((status) => t(`bills:status.${status}`)),
    formatLocalDate("2026-12-28", language),
    t("common:day.ahead", { count: 3 }),
    t("common:day.overdue", { count: 1 }),
    t("common:day.overdue", { count: 5 }),
    t("bills:amount.left", { amount: formatPesos(500_00) }),
    t("errors:amount.aboveZero"),
    t("errors:record.notFound"),
  ];

  return (
    <main className="mx-auto grid max-w-phone content-start gap-8 px-4 pt-[calc(var(--safe-top)+16px)] pb-[calc(var(--safe-bottom)+32px)]">
      <fieldset className="grid gap-3">
        <legend className="mb-3 text-heading-lg text-ink">{t("language.label")}</legend>
        {languages.map((option) => (
          <label key={option} className="flex min-h-12 items-center gap-3 text-body text-ink">
            <input
              type="radio"
              name="language"
              checked={option === language}
              onChange={() => setLanguage(option)}
              className="size-6 accent-slate"
            />
            {t(`language.${option}`)}
          </label>
        ))}
      </fieldset>
      <ul className="divide-y divide-hairline rounded-lg bg-surface">
        {samples.map((sample) => (
          <li key={sample} className="px-4 py-3 text-body text-ink">
            {sample}
          </li>
        ))}
      </ul>
      <ul className="divide-y divide-hairline rounded-lg bg-surface">
        {builtInCategories.map(({ id }) => (
          <li key={id} className="px-4 py-3 text-body text-ink">
            {t(`categories:${id}.name`)}
          </li>
        ))}
      </ul>
    </main>
  );
}
