import { ListCard, SettingRow } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSlot } from "@/layout/slot";
import { version } from "../../../package.json";

/** The end of M-23. In the wide layout the list of sections has the privacy notice. */
export function AboutSettings() {
  const { t } = useTranslation(["settings", "privacy"]);
  const navigate = useNavigate();
  return (
    <section className="grid gap-3">
      {useSlot() === "screen" ? (
        <ListCard label={t("about")}>
          <SettingRow label={t("privacy:title")} onPress={() => void navigate({ to: "/privacy" })} />
        </ListCard>
      ) : null}
      <p className="text-caption text-mute">{t("version", { version })}</p>
    </section>
  );
}
