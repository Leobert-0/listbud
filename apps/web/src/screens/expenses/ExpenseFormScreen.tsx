import type { Expense } from "@listbud/domain";
import { Button, ErrorNote, ListCard, Skeleton } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { DraftLine } from "@/layout/DraftLine";
import { FormError } from "@/layout/FormError";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useExpenseDetail, useExpenseHabits, useSaveExpense } from "@/lib/expenseQueries";
import { type FormCategory, useCurrentMember } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFormDraft, useKeepDraft } from "@/lib/useFormDraft";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { ExpenseFields } from "./ExpenseFields";
import { type ExpenseFormInput, emptyExpenseForm, expenseFormOf, expenseFormSchema } from "./expenseForm";

/** M-10, for a new expense. */
export function NewExpenseScreen() {
  const { t } = useTranslation("expenses");
  const today = useToday();
  const habits = useExpenseHabits(today);
  const payer = useCurrentMember();
  const title = t("form.titleNew");
  if (!habits || !payer) return <Waiting title={title} />;
  const start = emptyExpenseForm({ today, method: habits.lastMethod, paidBy: payer.userId });
  return <ExpenseForm title={title} original={null} start={start} categories={habits.categories} />;
}

/** M-10, for an expense that is there already. */
export function EditExpenseScreen({ expenseId }: { expenseId: string }) {
  const { t } = useTranslation(["expenses", "errors"]);
  const detail = useExpenseDetail(expenseId);
  const expense = detail.data?.expense;
  const habits = useExpenseHabits(useToday(), expense?.categoryId);
  const title = t("menu.edit");
  if (detail.isError) {
    return (
      <StackShell title={title}>
        <ErrorNote message={t(detail.error.messageKey)} onRetry={() => void detail.refetch()} />
      </StackShell>
    );
  }
  if (!expense || !habits) return <Waiting title={title} />;
  return <ExpenseForm title={title} original={expense} start={expenseFormOf(expense)} categories={habits.categories} />;
}

function Waiting({ title }: { title: string }) {
  return (
    <StackShell title={title}>
      <div aria-busy>
        <ListCard>
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </ListCard>
      </div>
    </StackShell>
  );
}

type Props = {
  title: string;
  original: Expense | null;
  start: ExpenseFormInput;
  categories: readonly FormCategory[];
};

function ExpenseForm({ title, original, start, categories }: Props) {
  const { t } = useTranslation("expenses");
  const today = useToday();
  const goBack = useGoBack();
  const navigate = useNavigate();
  const formId = useId();
  const isNew = original === null;
  const draft = useFormDraft("expense", { isNew, today });
  const id = original?.id ?? draft.id;
  const save = useSaveExpense(original, () => void navigate({ to: "/expenses/new" }));
  const form = useAppForm({ schema: expenseFormSchema(today), defaultValues: draft.values ?? start });
  const { isDirty } = form.formState;
  // A new expense needs no question before leaving, because it is kept while it is typed.
  useKeepDraft("expense", { id, isNew, today, subscribe: form.subscribe });

  const submit = form.handleSubmit(({ amountCentavos, ...values }) => {
    if (amountCentavos === null) return;
    save.mutate(
      { ...values, id, amountCentavos },
      {
        onSuccess: () => {
          draft.forget();
          goBack({ saved: true });
        },
      },
    );
  });
  const startOver = () => {
    draft.startOver();
    form.reset(start);
  };

  return (
    <StackShell
      title={title}
      footer={
        <ActionBand>
          <FormError error={save.error} />
          <Button variant="primary" type="submit" form={formId} loading={save.isPending} className="w-full">
            {t("form.save")}
          </Button>
        </ActionBand>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="grid gap-6">
        {draft.values ? <DraftLine onStartOver={startOver} /> : null}
        <ExpenseFields form={form} categories={categories} today={today} autoFocus={isNew} />
      </form>
      <UnsavedChangesGuard when={!isNew && isDirty && !save.isSuccess} />
    </StackShell>
  );
}
