import type { AskDraft } from "@listbud/agent";
import { billPeriodId } from "@listbud/ledger";
import { useTranslation } from "react-i18next";
import { useSaveBill } from "@/lib/billQueries";
import { type FormCategory, useFormCategories } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useToday } from "@/lib/useToday";
import { BillFields } from "@/screens/bills/BillFields";
import { type BillFormInput, billFormSchema, billToSave, emptyBillForm, usualFor } from "@/screens/bills/billForm";
import { usePreferences } from "@/stores/preferences";
import { DraftButtons } from "./DraftButtons";
import { keptValues, useDraftId, useKeepInAnswer } from "./keptDraft";

const NO_PHOTOS = { added: [], removed: [] };

type Props = {
  asked: Extract<AskDraft, { kind: "bill" }>;
  kept: { id: string; values: Record<string, unknown> } | null;
  isLatest: boolean;
  onChange: (draft: unknown) => void;
  onDiscard: () => void;
  /** With the ID of its first due date. */
  onSaved: (id: string) => void;
};

export function BillDraftForm(props: Props) {
  const categories = useFormCategories("bill", props.asked.categoryId);
  return categories ? <Form {...props} categories={categories} /> : null;
}

function Form({
  asked,
  kept,
  isLatest,
  categories,
  onChange,
  onDiscard,
  onSaved,
}: Props & { categories: FormCategory[] }) {
  const { t } = useTranslation(["bills", "ask"]);
  const today = useToday();
  const ownReminderDays = usePreferences((state) => state.reminderDays);
  const id = useDraftId(kept);
  const save = useSaveBill(today, NO_PHOTOS);
  const form = useAppForm({
    schema: billFormSchema,
    defaultValues: keptValues(startOf(asked, categories, ownReminderDays), kept),
  });
  useKeepInAnswer({ asked, id, subscribe: form.subscribe, onChange });

  const submit = form.handleSubmit((values) => {
    const providers = categories.find((category) => category.id === values.categoryId)?.bill?.providers ?? [];
    save.mutate(billToSave(values, { id, original: null, providers, today }), {
      onSuccess: (bill) => onSaved(billPeriodId(bill.id, bill.recurrence.firstDueOn)),
    });
  });
  return (
    <form noValidate onSubmit={submit} aria-label={t("form.titleNew")} className="grid gap-6">
      <BillFields
        form={form}
        categories={categories}
        isNew
        today={today}
        photos={null}
        emptyMark={t("ask:draft.addThis")}
      />
      <DraftButtons
        label={t("form.save")}
        isLatest={isLatest}
        isSaving={save.isPending}
        error={save.error}
        onDiscard={onDiscard}
      />
    </form>
  );
}

function startOf(
  { categoryId, name, amountCentavos, dueOn }: Props["asked"],
  categories: readonly FormCategory[],
  ownReminderDays: readonly number[] | null,
): BillFormInput {
  const category = categories.find(({ id }) => id === categoryId);
  return {
    ...emptyBillForm(ownReminderDays ?? undefined),
    ...(category && usualFor(category, ownReminderDays)),
    categoryId,
    name,
    amountCentavos,
    firstDueOn: dueOn ?? "",
  };
}
