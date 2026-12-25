import type { Language } from "@listbud/i18n";
import { ListCard, SegmentedControl, SwitchRow } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

/** Language, text size and motion. On Settings and on Welcome, because some people need them to read at all. */
export function ReadingSettings() {
  const { t } = useTranslation("settings");
  const { language, setLanguage, largeText, setLargeText, reduceMotion, setReduceMotion } = usePreferences();
  return (
    <div className="grid gap-4">
      <SegmentedControl<Language>
        label={t("language.label")}
        options={[
          { value: "en", label: t("language.en") },
          { value: "fil", label: t("language.fil") },
        ]}
        value={language}
        onChange={setLanguage}
      />
      <ListCard label={t("display")}>
        <SwitchRow label={t("largeText")} checked={largeText} onChange={setLargeText} />
        <SwitchRow
          label={t("reduceMotion")}
          helper={t("reduceMotionHelp")}
          checked={reduceMotion}
          onChange={setReduceMotion}
        />
      </ListCard>
    </div>
  );
}
