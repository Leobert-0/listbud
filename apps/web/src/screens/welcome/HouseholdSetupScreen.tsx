import { type AppError, householdInputSchema, joinInputSchema } from "@listbud/domain";
import { Button, Field, Input, ListCard, ListRow } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, House, Users } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { PlainShell } from "@/layout/PlainShell";
import { useAccount } from "@/lib/account";
import { useCreateHousehold } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFinishSetup } from "@/lib/useFinishSetup";
import { useGoBack } from "@/lib/useGoBack";
import { useOnline } from "@/lib/useOnline";
import { useSession } from "@/stores/session";

/** M-03 */
export function HouseholdSetupScreen({ step }: { step: "create" | "join" | undefined }) {
  if (step === "create") return <CreateStep />;
  if (step === "join") return <JoinStep />;
  return <ChoiceStep />;
}

function BackButton() {
  const { t } = useTranslation("common");
  const goBack = useGoBack();
  return (
    <Button variant="link" onClick={() => goBack()}>
      {t("action.back")}
    </Button>
  );
}

function ChoiceStep() {
  const { t } = useTranslation("welcome");
  const navigate = useNavigate();
  const choices = [
    { step: "create", icon: House },
    { step: "join", icon: Users },
  ] as const;
  return (
    <PlainShell actions={<BackButton />}>
      <h1 className="text-heading-lg">{t("setup.title")}</h1>
      <ListCard label={t("setup.title")}>
        {choices.map(({ step, icon: Icon }) => (
          <ListRow
            key={step}
            leading={<Icon aria-hidden className="size-6 shrink-0 text-ink-muted" />}
            title={t(`setup.${step}`)}
            subtitle={t(`setup.${step}Hint`)}
            trailing={<ChevronRight aria-hidden className="size-5 text-mute" />}
            onPress={() => void navigate({ to: "/welcome/household", search: { step } })}
          />
        ))}
      </ListCard>
    </PlainShell>
  );
}

function CreateStep() {
  const { t } = useTranslation("welcome");
  const formId = useId();
  const create = useCreateHousehold();
  const finishSetup = useFinishSetup();
  const { text, errorOf, handleSubmit } = useAppForm({
    schema: householdInputSchema,
    defaultValues: { name: "", displayName: "" },
    firstField: "name",
  });

  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" type="submit" form={formId} loading={create.isPending} className="w-full">
            {t("setup.finish")}
          </Button>
          <BackButton />
        </>
      }
    >
      <h1 className="text-heading-lg">{t("setup.create")}</h1>
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit((input) => create.mutate(input, { onSuccess: finishSetup }))}
        className="grid gap-4"
      >
        <Field label={t("setup.name")} helper={t("setup.nameHelp")} error={errorOf("name")}>
          {(control) => <Input {...control} {...text("name")} autoComplete="off" />}
        </Field>
        <Field label={t("setup.yourName")} helper={t("setup.yourNameHelp")} error={errorOf("displayName")}>
          {(control) => <Input {...control} {...text("displayName")} autoComplete="given-name" />}
        </Field>
        <FormError error={create.error} />
      </form>
    </PlainShell>
  );
}

function JoinStep() {
  const { t } = useTranslation("welcome");
  const online = useOnline();
  const signedIn = useSession((state) => state.signedIn);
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
  const finishSetup = useFinishSetup();
  const account = useAccount();
  const [failure, setFailure] = useState<AppError | null>(null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: joinInputSchema,
    defaultValues: { code: "", displayName: "" },
    firstField: "code",
  });

  const send = handleSubmit(async (input) => {
    const result = await account.joinHousehold(input);
    setFailure(result.ok ? null : result.error);
    if (result.ok) finishSetup();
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
