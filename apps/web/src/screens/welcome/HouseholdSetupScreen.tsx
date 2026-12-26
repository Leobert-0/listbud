import { householdInputSchema } from "@listbud/domain";
import { Button, Field, Input, ListCard, ListRow, toast } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, House, Users } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { PlainShell } from "@/layout/PlainShell";
import { useCreateHousehold } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFinishSetup } from "@/lib/useFinishSetup";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";
import { BackButton } from "./BackButton";
import { JoinStep } from "./JoinStep";

/** M-03 */
export function HouseholdSetupScreen({ step }: { step: "create" | "join" | undefined }) {
  if (step === "create") return <CreateStep />;
  if (step === "join") return <JoinStep />;
  return <ChoiceStep />;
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
  const { t } = useTranslation(["welcome", "errors"]);
  const formId = useId();
  const create = useCreateHousehold();
  const finishSetup = useFinishSetup();
  const { connection } = useCloud();
  const signedIn = useSession(({ account }) => account !== null);
  const { text, errorOf, handleSubmit, formState } = useAppForm({
    schema: householdInputSchema,
    defaultValues: { name: "", displayName: "" },
    firstField: "name",
  });

  const send = handleSubmit(async (input) => {
    try {
      await create.mutateAsync(input);
    } catch {
      return; // the form shows create.error
    }
    // It is on this device already. Settings offers to put it online when this fails.
    const online = signedIn ? await connection.putOnline() : null;
    if (online && !online.ok) toast.error(t(online.error.messageKey));
    finishSetup();
  });

  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" type="submit" form={formId} loading={formState.isSubmitting} className="w-full">
            {t("setup.finish")}
          </Button>
          <BackButton />
        </>
      }
    >
      <h1 className="text-heading-lg">{t("setup.create")}</h1>
      <form id={formId} noValidate onSubmit={send} className="grid gap-4">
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
