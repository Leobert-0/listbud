import { ListCard, SectionHeading, SettingRow } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { appEnv } from "@/lib/appEnv";
import { useCurrentMember } from "@/lib/queries";
import { AccountSettings } from "./AccountSettings";
import { DeveloperTools } from "./DeveloperTools";
import { ReadingSettings } from "./ReadingSettings";

/** M-23. The other rows come with the screens they open. */
export function SettingsScreen() {
  const { t } = useTranslation(["settings", "budgets", "reminders"]);
  const navigate = useNavigate();
  const member = useCurrentMember();
  return (
    <StackShell title={t("title")}>
      <ReadingSettings />
      {member ? (
        <section className="grid gap-3">
          <SectionHeading title={t("records")} />
          <ListCard label={t("records")}>
            <SettingRow label={t("reminders:title")} onPress={() => void navigate({ to: "/reminders" })} />
            <SettingRow label={t("budgets:title")} onPress={() => void navigate({ to: "/budgets" })} />
            {member.role === "viewer" ? null : (
              <>
                <SettingRow label={t("categories.title")} onPress={() => void navigate({ to: "/categories" })} />
                <SettingRow label={t("export.title")} onPress={() => void navigate({ to: "/export" })} />
              </>
            )}
          </ListCard>
        </section>
      ) : null}
      <AccountSettings />
      {appEnv.showDevScreens ? <DeveloperTools /> : null}
    </StackShell>
  );
}
