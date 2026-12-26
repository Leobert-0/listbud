import { type AppError, confirmEmailInputSchema, type Result } from "@listbud/domain";
import { Button, Field, toast } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useAppForm } from "@/lib/useAppForm";
import { useCloud } from "@/providers/SyncProvider";
import { EmailCodeInput } from "./EmailCodeInput";

type Props = { email: string; onConfirmed: () => Promise<Result<unknown>> };

/** The second step of a new account. A code and not a link, because a link would open the browser and not the app. */
export function ConfirmEmailForm({ email, onConfirmed }: Props) {
  const { t } = useTranslation("welcome");
  const { account } = useCloud();
  const [failure, setFailure] = useState<AppError | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: confirmEmailInputSchema,
    defaultValues: { code: "" },
    firstField: "code",
  });

  const send = handleSubmit(async ({ code }) => {
    setFailure(null);
    const confirmed = await account.confirm({ email, code });
    const result = confirmed.ok ? await onConfirmed() : confirmed;
    if (!result.ok) setFailure(result.error);
  });
  const sendAgain = async () => {
    const sent = await account.sendConfirmCode(email);
    setFailure(sent.ok ? null : sent.error);
    if (sent.ok) toast(t("account.codeSentAgain"));
  };

  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <p className="wrap-anywhere text-body-lg">{t("account.confirmHelp", { email })}</p>
      <Field label={t("account.code")} helper={t("account.codeHelp")} error={errorOf("code")}>
        {(control) => <EmailCodeInput {...control} {...text("code")} />}
      </Field>
      <FormError error={failure} />
      <Button variant="primary" type="submit" loading={formState.isSubmitting} className="w-full">
        {t("account.confirm")}
      </Button>
      <Button variant="link" className="justify-self-center" onClick={() => void sendAgain()}>
        {t("account.sendAgain")}
      </Button>
    </form>
  );
}
