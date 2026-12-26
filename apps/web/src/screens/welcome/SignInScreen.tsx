import { Button } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PlainShell } from "@/layout/PlainShell";
import { useHousehold } from "@/lib/queries";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useOnline } from "@/lib/useOnline";
import { useIsSample } from "@/providers/DataProvider";
import { usePreferences } from "@/stores/preferences";
import { PasswordForm } from "./PasswordForm";
import { ResetForm } from "./ResetForm";

type AccountForm = "sign-in" | "create" | "reset";
type Props = {
  form: AccountForm;
  /** Goes on to the invite code. */
  joining: boolean;
};

const titles = {
  "sign-in": "account.signInTitle",
  create: "account.createTitle",
  reset: "account.resetTitle",
} as const;

/** M-02 */
export function SignInScreen({ form, joining }: Props) {
  const { t } = useTranslation(["welcome", "privacy"]);
  const online = useOnline();
  const keyboardOpen = useKeyboardOpen();
  const isSample = useIsSample();
  const household = useHousehold();
  const chosen = usePreferences((state) => state.started);
  const started = isSample ? chosen : Boolean(household.data);

  return (
    <PlainShell
      actions={
        keyboardOpen ? null : (
          <>
            <Button variant={online ? "slate" : "primary"} className="w-full" asChild>
              <Link to={started ? "/" : "/welcome/household"}>{t("account.withoutAccount")}</Link>
            </Button>
            <p className="text-caption text-mute">{t("account.staysHere")}</p>
            <Button variant="link" size="sm" className="justify-self-center" asChild>
              <Link to="/welcome/privacy">{t("privacy:link")}</Link>
            </Button>
          </>
        )
      }
    >
      <h1 className="text-heading-lg">{t(titles[form])}</h1>
      {!online ? (
        <p className="text-body-lg">{t("account.offline")}</p>
      ) : form === "reset" ? (
        <ResetForm joining={joining} />
      ) : (
        <PasswordForm form={form} joining={joining} />
      )}
    </PlainShell>
  );
}
