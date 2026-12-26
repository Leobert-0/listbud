import { type AppError, joinInputSchema } from "@listbud/domain";
import { Button, Field, Input } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { PlainShell } from "@/layout/PlainShell";
import { useOpenConnection } from "@/lib/useAfterSignIn";
import { useAppForm } from "@/lib/useAppForm";
import { useOnline } from "@/lib/useOnline";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";
import { BackButton } from "./BackButton";

/** Joins a household with a code, on a new device or on one that has records already. */
export function JoinStep() {
  const { t } = useTranslation("welcome");
  const online = useOnline();
  const signedIn = useSession(({ account }) => account !== null);
  if (!online) return <JoinNote text={t("setup.joinOffline")} />;
  if (!signedIn) {
    return (
      <JoinNote
        text={t("setup.joinNeedsAccount")}
        action={
          <Button variant="primary" className="w-full" asChild>
            <Link to="/sign-in" search={{ next: "join" }} replace>
              {t("signIn")}
            </Link>
          </Button>
        }
      />
    );
  }
  return <JoinForm />;
}

function JoinNote({ text, action }: { text: string; action?: ReactNode }) {
  const { t } = useTranslation("welcome");
  return (
    <PlainShell
      actions={
        <>
          {action}
          <BackButton />
        </>
      }
    >
      <h1 className="text-heading-lg">{t("setup.join")}</h1>
      <p className="text-body-lg">{text}</p>
    </PlainShell>
  );
}

function JoinForm() {
  const { t } = useTranslation("welcome");
  const formId = useId();
  const open = useOpenConnection();
  const { connection } = useCloud();
  const [failure, setFailure] = useState<AppError | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: joinInputSchema,
    defaultValues: { code: "", displayName: "" },
    firstField: "code",
  });

  const send = handleSubmit(async (input) => {
    const state = await connection.join(input);
    setFailure(state.ok ? null : state.error);
    if (state.ok) open(state.data);
  });

  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" type="submit" form={formId} loading={formState.isSubmitting} className="w-full">
            {t("setup.joinAction")}
          </Button>
          <BackButton />
        </>
      }
    >
      <h1 className="text-heading-lg">{t("setup.join")}</h1>
      <form id={formId} noValidate onSubmit={send} className="grid gap-4">
        <Field label={t("setup.code")} helper={t("setup.codeHelp")} error={errorOf("code")}>
          {(control) => (
            <Input
              {...control}
              {...text("code")}
              className="font-mono uppercase"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
            />
          )}
        </Field>
        <Field label={t("setup.yourName")} helper={t("setup.yourNameHelp")} error={errorOf("displayName")}>
          {(control) => <Input {...control} {...text("displayName")} autoComplete="given-name" />}
        </Field>
        <FormError error={failure} />
      </form>
    </PlainShell>
  );
}
