import { type Expense, newId } from "@listbud/domain";
import { Button, ErrorNote, ListCard, Skeleton } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { FormError } from "@/layout/FormError";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useExpenseDetail, useExpenseHabits, useSaveExpense } from "@/lib/expenseQueries";
import { type FormCategory, useCurrentMember } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { useSession } from "@/stores/session";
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
  // Made once, so that a second try after a failure does not add the expense twice.
  const [id] = useState(() => original?.id ?? newId());
  const [draft, setDraft] = useState(() => {
    const kept = useSession.getState().expenseDraft;
    return original === null && kept?.day === today ? kept.values : null;
  });
  const keepDraft = useSession((state) => state.setExpenseDraft);
  const save = useSaveExpense(original, () => void navigate({ to: "/expenses/new" }));
  const form = useAppForm({ schema: expenseFormSchema(today), defaultValues: draft ?? start });
  const { isDirty } = form.formState;

  // A new expense is kept while it is typed, so leaving by accident costs nothing and needs no question.
  const { subscribe } = form;
  useEffect(() => {
    if (original) return;
    return subscribe({
      formState: { values: true, isDirty: true },
      callback: ({ values, isDirty: changed }) => {
        if (changed) keepDraft({ day: today, values });
      },
    });
  }, [subscribe, original, today, keepDraft]);

  const submit = form.handleSubmit(({ amountCentavos, ...values }) => {
    if (amountCentavos === null) return;
    save.mutate(
      { ...values, id, amountCentavos },
      {
        onSuccess: () => {
          if (!original) keepDraft(null);
          goBack({ saved: true });
        },
      },
    );
  });
  const startOver = () => {
    keepDraft(null);
    setDraft(null);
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
        {draft ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <p className="text-body">{t("form.draft")}</p>
            <Button variant="link" size="sm" onClick={startOver}>
              {t("form.startOver")}
            </Button>
          </div>
        ) : null}
        <ExpenseFields form={form} categories={categories} today={today} autoFocus={original === null} />
      </form>
      <UnsavedChangesGuard when={original !== null && isDirty && !save.isSuccess} />
    </StackShell>
  );
}
