import type { Frequency, LocalDate } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useLanguage } from "../../lib/useLanguage";
import { ChipGroup } from "../chip-group/ChipGroup";

/** The most common first. */
const order: Record<Frequency, number> = { monthly: 0, weekly: 1, quarterly: 2, yearly: 3, once: 4 };
const frequencies = (Object.keys(order) as Frequency[]).sort((a, b) => order[a] - order[b]);

type Props = {
  label: string;
  value: Frequency;
  onChange: (value: Frequency) => void;
  /** The due dates after the first one, from the ledger. Three are shown. A bill that is due once has none. */
  nextDates: readonly LocalDate[];
};

export function RepeatPicker({ label, value, onChange, nextDates }: Props) {
  const { t } = useTranslation("bills");
  const { formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  const shown = nextDates.slice(0, 3);
  // Yearly dates are the same day three times, so the year is what tells them apart.
  const style = value === "yearly" ? "long" : "short";

  return (
    <div>
      <ChipGroup
        label={label}
        options={frequencies.map((frequency) => ({ value: frequency, label: t(`repeat.${frequency}`) }))}
        value={value}
        onChange={onChange}
      />
      <p aria-live="polite" className="mt-2 text-caption text-mute tabular">
        {shown.length > 0
          ? t("repeat.next", { dates: shown.map((date) => formatLocalDate(date, language, style)).join(", ") })
          : null}
      </p>
    </div>
  );
}
