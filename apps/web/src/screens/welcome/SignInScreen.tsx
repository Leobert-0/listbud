import { type AppError, createAccountInputSchema, resetPasswordInputSchema, signInInputSchema } from "@listbud/domain";
import { Button, Field, Input } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { PlainShell } from "@/layout/PlainShell";
import { useAccount } from "@/lib/account";
import { useHousehold } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFinishSetup } from "@/lib/useFinishSetup";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useOnline } from "@/lib/useOnline";
import { useIsSample } from "@/providers/DataProvider";
import { usePreferences } from "@/stores/preferences";
import { PasswordInput } from "./PasswordInput";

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
  const { t } = useTranslation("welcome");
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

function PasswordForm({ form, joining }: { form: "sign-in" | "create"; joining: boolean }) {
  const { t } = useTranslation("welcome");
  const navigate = useNavigate();
  const finishSetup = useFinishSetup();
  const account = useAccount();
  const [failure, setFailure] = useState<AppError | null>(null);
  const creating = form === "create";
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: creating ? createAccountInputSchema : signInInputSchema,
    defaultValues: { email: "", password: "" },
    firstField: "email",
  });
  const next = joining ? ({ next: "join" } as const) : {};

  const send = handleSubmit(async (input) => {
    setFailure(null);
    const result = creating ? await account.createAccount(input) : await account.signIn(input);
    if (!result.ok) setFailure(result.error);
    else if (joining) void navigate({ to: "/welcome/household", search: { step: "join" }, replace: true });
    else if (creating) void navigate({ to: "/welcome/household", replace: true });
    else finishSetup();
  });

  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <Field label={t("account.email")} error={errorOf("email")}>
        {(control) => <Input {...control} {...text("email")} type="email" autoComplete="email" autoCapitalize="none" />}
      </Field>
      <Field
        label={t("account.password")}
        helper={creating ? t("account.passwordHelp") : undefined}
        error={errorOf("password")}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...text("password")}
            autoComplete={creating ? "new-password" : "current-password"}
          />
        )}
      </Field>
      <FormError error={failure} />
      <Button variant="primary" type="submit" loading={formState.isSubmitting} className="w-full">
        {t(titles[form])}
      </Button>
      <div className="grid justify-items-center">
        <Button variant="link" asChild>
          <Link to="/sign-in" search={creating ? next : { form: "create", ...next }} replace>
            {creating ? t("account.toSignIn") : t("account.toCreate")}
          </Link>
        </Button>
        {creating ? null : (
          <Button variant="link" asChild>
            <Link to="/sign-in" search={{ form: "reset", ...next }} replace>
              {t("account.forgot")}
            </Link>
          </Button>
        )}
      </div>
    </form>
  );
}

function ResetForm({ joining }: { joining: boolean }) {
  const { t } = useTranslation("welcome");
  const account = useAccount();
  const [failure, setFailure] = useState<AppError | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: resetPasswordInputSchema,
    defaultValues: { email: "" },
    firstField: "email",
  });

  const send = handleSubmit(async ({ email }) => {
    const result = await account.sendResetLink(email);
    setFailure(result.ok ? null : result.error);
    if (result.ok) setSentTo(email);
  });

  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      {sentTo ? (
        <p role="status" className="wrap-anywhere text-body-lg">
          {t("account.linkSent", { email: sentTo })}
        </p>
      ) : (
        <>
          <Field label={t("account.email")} error={errorOf("email")}>
            {(control) => (
              <Input {...control} {...text("email")} type="email" autoComplete="email" autoCapitalize="none" />
            )}
          </Field>
          <FormError error={failure} />
          <Button variant="primary" type="submit" loading={formState.isSubmitting} className="w-full">
            {t("account.sendLink")}
          </Button>
        </>
      )}
      <Button variant="link" className="justify-self-center" asChild>
        <Link to="/sign-in" search={joining ? { next: "join" } : {}} replace>
          {t("signIn")}
        </Link>
      </Button>
    </form>
  );
}
