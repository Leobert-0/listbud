import { type AppError, newPasswordInputSchema, resetPasswordInputSchema } from "@listbud/domain";
import { Button, Field, Input } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useAfterSignIn } from "@/lib/useAfterSignIn";
import { useAppForm } from "@/lib/useAppForm";
import { useCloud } from "@/providers/SyncProvider";
import { EmailCodeInput } from "./EmailCodeInput";
import { PasswordInput } from "./PasswordInput";

/** First the address, then the code from the email with the new password. */
export function ResetForm({ joining }: { joining: boolean }) {
  const { t } = useTranslation("welcome");
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <>
      {sentTo ? <NewPasswordForm email={sentTo} joining={joining} /> : <AddressForm onSent={setSentTo} />}
      <Button variant="link" className="justify-self-center" asChild>
        <Link to="/sign-in" search={joining ? { next: "join" } : {}} replace>
          {t("signIn")}
        </Link>
      </Button>
    </>
  );
}

function AddressForm({ onSent }: { onSent: (email: string) => void }) {
  const { t } = useTranslation("welcome");
  const { account } = useCloud();
  const [failure, setFailure] = useState<AppError | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: resetPasswordInputSchema,
    defaultValues: { email: "" },
    firstField: "email",
  });

  const send = handleSubmit(async ({ email }) => {
    const result = await account.sendResetCode(email);
    setFailure(result.ok ? null : result.error);
    if (result.ok) onSent(email);
  });

  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <Field label={t("account.email")} error={errorOf("email")}>
        {(control) => <Input {...control} {...text("email")} type="email" autoComplete="email" autoCapitalize="none" />}
      </Field>
      <FormError error={failure} />
      <Button variant="primary" type="submit" loading={formState.isSubmitting} className="w-full">
        {t("account.sendCode")}
      </Button>
    </form>
  );
}

function NewPasswordForm({ email, joining }: { email: string; joining: boolean }) {
  const { t } = useTranslation("welcome");
  const { account } = useCloud();
  const afterSignIn = useAfterSignIn({ joining });
  const [failure, setFailure] = useState<AppError | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: newPasswordInputSchema,
    defaultValues: { code: "", password: "" },
    firstField: "code",
  });

  const send = handleSubmit(async (input) => {
    setFailure(null);
    const changed = await account.setNewPassword({ email, ...input });
    const result = changed.ok ? await afterSignIn() : changed;
    if (!result.ok) setFailure(result.error);
  });

  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <p role="status" className="wrap-anywhere text-body-lg">
        {t("account.codeSent", { email })}
      </p>
      <Field label={t("account.code")} helper={t("account.codeHelp")} error={errorOf("code")}>
        {(control) => <EmailCodeInput {...control} {...text("code")} />}
      </Field>
      <Field label={t("account.newPassword")} helper={t("account.passwordHelp")} error={errorOf("password")}>
        {(control) => <PasswordInput {...control} {...text("password")} autoComplete="new-password" />}
      </Field>
      <FormError error={failure} />
      <Button variant="primary" type="submit" loading={formState.isSubmitting} className="w-full">
        {t("account.savePassword")}
      </Button>
    </form>
  );
}
