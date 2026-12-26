import { type AccountInput, type AppError, createAccountInputSchema, signInInputSchema } from "@listbud/domain";
import { Button, Field, Input } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useAfterSignIn } from "@/lib/useAfterSignIn";
import { useAppForm } from "@/lib/useAppForm";
import { useCloud } from "@/providers/SyncProvider";
import { ConfirmEmailForm } from "./ConfirmEmailForm";
import { PasswordInput } from "./PasswordInput";

const titles = { "sign-in": "account.signInTitle", create: "account.createTitle" } as const;

/** Email and password, for a new account or one that exists. A new one may need the code from an email. */
export function PasswordForm({ form, joining }: { form: "sign-in" | "create"; joining: boolean }) {
  const { t } = useTranslation("welcome");
  const { account } = useCloud();
  const afterSignIn = useAfterSignIn({ joining });
  const [failure, setFailure] = useState<AppError | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const creating = form === "create";
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: creating ? createAccountInputSchema : signInInputSchema,
    defaultValues: { email: "", password: "" },
    firstField: "email",
  });
  const next = joining ? ({ next: "join" } as const) : {};

  /** Null when the person is signed in. */
  const enter = async (input: AccountInput): Promise<AppError | "confirm" | null> => {
    const result = creating ? await account.createAccount(input) : await account.signIn(input);
    if (result.ok) return result.data === "confirm" ? "confirm" : null;
    if (result.error.messageKey !== "errors:account.notConfirmed") return result.error;
    // The first code is too old by now.
    const sent = await account.sendConfirmCode(input.email);
    return sent.ok ? "confirm" : sent.error;
  };

  const send = handleSubmit(async (input) => {
    setFailure(null);
    const problem = await enter(input);
    if (problem === "confirm") return setConfirming(input.email);
    if (problem) return setFailure(problem);
    const opened = await afterSignIn();
    if (!opened.ok) setFailure(opened.error);
  });

  if (confirming) return <ConfirmEmailForm email={confirming} onConfirmed={afterSignIn} />;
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
