import { useTranslation } from "react-i18next";
import { ChipGroup } from "../chip-group/ChipGroup";

const DAYS = [3, 1, 0] as const;

type Props = {
  label: string;
  /** Days before the due date. 0 is the day itself. */
  value: readonly number[];
  onChange: (value: number[]) => void;
};

export function ReminderPicker({ label, value, onChange }: Props) {
  const { t } = useTranslation("bills");
  return (
    <ChipGroup
      multiple
      label={label}
      options={DAYS.map((days) => ({
        value: String(days),
        label: days === 0 ? t("reminder.onTheDay") : t("reminder.before", { count: days }),
      }))}
      value={value.map(String)}
      onChange={(chosen) => onChange(chosen.map(Number))}
    />
  );
}
