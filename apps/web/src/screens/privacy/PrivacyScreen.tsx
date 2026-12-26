import { SectionHeading } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { appEnv } from "@/lib/appEnv";
import { useCloud } from "@/providers/SyncProvider";

/**
 * The privacy notice (RA 10173). It says what the app does, so a change in what is kept or sent has to change it too.
 * Without a project nothing leaves the device, and the parts about the server are left out.
 */
export function PrivacyScreen() {
  const { t } = useTranslation("privacy");
  const { isAvailable } = useCloud();
  const parts = isAvailable
    ? (["device", "server", "people", "ask", "erase", "rights"] as const)
    : (["device", "eraseDevice", "rights"] as const);
  return (
    <StackShell title={t("title")}>
      <p className="text-body-lg text-ink">{t("intro")}</p>
      {parts.map((part) => (
        <section key={part} className="grid gap-2">
          <SectionHeading title={t(`${part}.title`)} />
          <p className="text-body text-ink-muted">{t(`${part}.text`)}</p>
        </section>
      ))}
      {appEnv.contactEmail ? (
        <section className="grid gap-2">
          <SectionHeading title={t("contact.title")} />
          <p className="text-body text-ink-muted">{t("contact.text")}</p>
          <a
            className="inline-flex min-h-12 items-center justify-self-start wrap-anywhere text-body text-ink underline underline-offset-4"
            href={`mailto:${appEnv.contactEmail}`}
          >
            {appEnv.contactEmail}
          </a>
        </section>
      ) : null}
    </StackShell>
  );
}
