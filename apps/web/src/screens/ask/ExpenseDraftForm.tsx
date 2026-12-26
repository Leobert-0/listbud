import type { AskDraft } from "@listbud/agent";
import type { PaymentMethod } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { useExpenseHabits, useSaveExpense } from "@/lib/expenseQueries";
import { type FormCategory, useCurrentMember } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useToday } from "@/lib/useToday";
import { ExpenseFields } from "@/screens/expenses/ExpenseFields";
import { emptyExpenseForm, expenseFormSchema } from "@/screens/expenses/expenseForm";
import { DraftButtons } from "./DraftButtons";
import { keptValues, useDraftId, useKeepInAnswer } from "./keptDraft";

const NO_PHOTOS = { added: [], removed: [] };

type Props = {
  asked: Extract<AskDraft, { kind: "expense" }>;
  kept: { id: string; values: Record<string, unknown> } | null;
  isLatest: boolean;
  onChange: (draft: unknown) => void;
  onDiscard: () => void;
  onSaved: (id: string) => void;
};

export function ExpenseDraftForm(props: Props) {
  const habits = useExpenseHabits(useToday(), props.asked.categoryId);
  const payer = useCurrentMember();
  if (!habits || !payer) return null;
  return <Form {...props} categories={habits.categories} method={habits.lastMethod} paidBy={payer.userId} />;
}

type FormProps = Props & { categories: readonly FormCategory[]; method: PaymentMethod; paidBy: string };

function Form({ asked, kept, isLatest, categories, method, paidBy, onChange, onDiscard, onSaved }: FormProps) {
  const { t } = useTranslation(["expenses", "ask"]);
  const today = useToday();
  const id = useDraftId(kept);
  const save = useSaveExpense({ original: null, photos: NO_PHOTOS });
  const { merchant, categoryId, amountCentavos, spentOn } = asked;
  const start = {
    ...emptyExpenseForm({ today, method, paidBy }),
    merchant,
    categoryId,
    amountCentavos,
    spentOn: spentOn ?? "",
  };
  const form = useAppForm({ schema: expenseFormSchema(today), defaultValues: keptValues(start, kept) });
  useKeepInAnswer({ asked, id, subscribe: form.subscribe, onChange });

  const submit = form.handleSubmit(({ amountCentavos: amount, ...values }) => {
    if (amount === null) return;
    save.mutate({ ...values, id, amountCentavos: amount }, { onSuccess: (expense) => onSaved(expense.id) });
  });
  return (
    <form noValidate onSubmit={submit} aria-label={t("form.titleNew")} className="grid gap-6">
      <ExpenseFields
        form={form}
        categories={categories}
        today={today}
        autoFocus={false}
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
