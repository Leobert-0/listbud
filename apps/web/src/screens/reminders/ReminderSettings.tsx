import { type ClockTime, formatClockTime } from "@listbud/domain";
import { DEFAULT_REMINDER_DAYS } from "@listbud/ledger";
import { Drawer, ListCard, OptionList, ReminderPicker, SectionHeading, SettingRow, SwitchRow } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

/** When people look at their phone: before work, at noon and in the evening. */
const TIMES: readonly ClockTime[] = ["06:00", "07:00", "08:00", "09:00", "12:00", "17:00", "18:00", "19:00", "20:00"];

type Props = {
  /** False in a browser, where the time and the hidden amounts would change nothing. */
  withNotifications: boolean;
  /** A viewer adds no bills. */
  canEdit: boolean;
};

/** For this phone. They change at once. */
export function ReminderSettings({ withNotifications, canEdit }: Props) {
  const { t } = useTranslation("reminders");
  const [choosing, setChoosing] = useState(false);
  const {
    language,
    reminderTime,
    setReminderTime,
    reminderDays,
    setReminderDays,
    hideReminderAmounts,
    setHideReminderAmounts,
  } = usePreferences();
  if (!withNotifications && !canEdit) return null;
  return (
    <section className="grid gap-4">
      <SectionHeading title={t("settings.title")} />
      {withNotifications ? (
        <ListCard label={t("settings.title")}>
          <SettingRow
            label={t("settings.time")}
            value={formatClockTime(reminderTime, language)}
            onPress={() => setChoosing(true)}
          />
          <SwitchRow
            label={t("settings.hideAmounts")}
            helper={t("settings.hideAmountsHelp")}
            checked={hideReminderAmounts}
            onChange={setHideReminderAmounts}
          />
        </ListCard>
      ) : null}
      {canEdit ? (
        <ReminderPicker
          label={t("settings.newBills")}
          value={reminderDays ?? DEFAULT_REMINDER_DAYS}
          onChange={setReminderDays}
        />
      ) : null}
      <Drawer open={choosing} onOpenChange={setChoosing}>
        <OptionList
          title={t("settings.time")}
          options={TIMES.map((time) => ({ value: time, label: formatClockTime(time, language) }))}
          value={reminderTime}
          onChoose={(time) => {
            setChoosing(false);
            setReminderTime(time);
          }}
        />
      </Drawer>
    </section>
  );
}
