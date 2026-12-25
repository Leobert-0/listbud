import { builtInCategories } from "@listbud/ledger";
import { type CategoryIcon, IconPicker, ListCard, SettingRow, SwitchRow } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

export function SettingSection() {
  const { t } = useTranslation("categories");
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  const [icon, setIcon] = useState<CategoryIcon>("package");
  return (
    <Section title="Settings">
      <ListCard label="Settings rows">
        <SettingRow label="Opens a screen" onPress={() => undefined} />
        <SettingRow label="With a value" value="3 days" onPress={() => undefined} />
        <SwitchRow label="On" checked={on} onChange={setOn} />
        <SwitchRow label="With an explanation" helper="One short sentence." checked={off} onChange={setOff} />
      </ListCard>
      <IconPicker
        label="Picture"
        options={builtInCategories.map((category) => ({ icon: category.icon, name: t(`${category.id}.name`) }))}
        value={icon}
        onChange={setIcon}
      />
    </Section>
  );
}
