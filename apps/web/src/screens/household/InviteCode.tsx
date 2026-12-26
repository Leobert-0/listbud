import { type AppError, addDays, type Household } from "@listbud/domain";
import { Button, Card, SectionHeading, toast } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useShortDate } from "@/lib/useShortDate";
import { useToday } from "@/lib/useToday";
import { useDevice } from "@/providers/DeviceProvider";
import { useCloud } from "@/providers/SyncProvider";

/** The server lets a code live for exactly this long, so on the last day it can stop at any hour. */
const DAYS = 7;

/** Makes a code and shows it once. The server never shows it again. */
export function InviteCode({ household, isAlone }: { household: Household; isAlone: boolean }) {
  const { t } = useTranslation(["household", "errors"]);
  const { members } = useCloud();
  const { share } = useDevice();
  const today = useToday();
  const dateText = useShortDate(today);
  const [made, setMade] = useState<{ code: string; date: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const invite = async () => {
    setBusy(true);
    const result = await members.invite();
    setBusy(false);
    setError(result.ok ? null : result.error);
    setCopied(false);
    if (result.ok) setMade({ code: inTwoParts(result.data), date: dateText(addDays(today, DAYS)) });
  };
  if (!made) {
    return (
      <div className="grid justify-items-start gap-4">
        {isAlone ? <p className="text-body text-ink-muted">{t("empty.alone")}</p> : null}
        <FormError error={error} />
        <Button variant="primary" loading={busy} onClick={() => void invite()}>
          {t("empty.action")}
        </Button>
      </div>
    );
  }

  const send = async (how: "copy" | "text", text: string) => {
    const sent = await share[how](text);
    if (!sent.ok) toast.error(t(sent.error.messageKey));
    // On the button itself: a toast would lie over Share.
    setCopied(sent.ok && how === "copy");
  };
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("invite.title")} />
      <Card className="grid gap-4">
        <div role="status">
          <p className="select-text font-mono text-heading-lg">{made.code}</p>
          <p className="text-caption text-mute">{t("invite.until", { date: made.date })}</p>
        </div>
        <p className="text-body text-ink-muted">{t("invite.help")}</p>
        <div className="flex flex-wrap gap-3">
          {share.canShareText ? (
            <Button
              variant="primary"
              onClick={() => void send("text", t("invite.message", { household: household.name, ...made }))}
            >
              {t("invite.share")}
            </Button>
          ) : null}
          <Button variant="slate" aria-live="polite" onClick={() => void send("copy", made.code)}>
            {t(copied ? "invite.copied" : "invite.copy")}
          </Button>
        </div>
        <FormError error={error} />
        <Button variant="link" className="justify-self-start" loading={busy} onClick={() => void invite()}>
          {t("invite.another")}
        </Button>
      </Card>
    </section>
  );
}

/** Easier to read out. The join form takes the space out again. */
const inTwoParts = (code: string) => `${code.slice(0, 5)} ${code.slice(5)}`;
