import type { Member } from "@listbud/domain";
import { ListCard, SectionHeading, SegmentedControl, SettingRow } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { appEnv } from "@/lib/appEnv";
import { useCurrentMember } from "@/lib/queries";
import { DevLinks } from "@/screens/not-built/DevLinks";
import { useSession } from "@/stores/session";
import { ReadingSettings } from "./ReadingSettings";

/** M-23. The other rows come with the screens they open. */
export function SettingsScreen() {
  const { t } = useTranslation("settings");
  const navigate = useNavigate();
  const member = useCurrentMember();
  return (
    <StackShell title={t("title")}>
      <ReadingSettings />
      {member && member.role !== "viewer" ? (
        <section className="grid gap-3">
          <SectionHeading title={t("records")} />
          <ListCard label={t("records")}>
            <SettingRow label={t("categories.title")} onPress={() => void navigate({ to: "/categories" })} />
          </ListCard>
        </section>
      ) : null}
      {appEnv.showDevScreens ? <DeveloperTools /> : null}
    </StackShell>
  );
}

/** For developers, so its text is not translated. A release never shows it. */
function DeveloperTools() {
  const role = useSession((state) => state.sampleRole);
  const setRole = useSession((state) => state.setSampleRole);
  return (
    <section className="grid gap-3">
      <SectionHeading title="Developer tools" />
      <SegmentedControl<Member["role"]>
        label="Use the sample household as"
        options={[
          { value: "owner", label: "Owner" },
          { value: "member", label: "Member" },
          { value: "viewer", label: "Viewer" },
        ]}
        value={role}
        onChange={setRole}
      />
      <DevLinks />
    </section>
  );
}
