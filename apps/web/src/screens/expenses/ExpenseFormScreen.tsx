import type { Expense } from "@listbud/domain";
import { Button, ErrorNote, ListCard, Skeleton } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { DraftLine } from "@/layout/DraftLine";
import { FormError } from "@/layout/FormError";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useExpenseDetail, useExpenseHabits, useSaveExpense } from "@/lib/expenseQueries";
import { type FormCategory, useCurrentMember } from "@/lib/queries";
import { useReceipt } from "@/lib/receiptQueries";
import { useAppForm } from "@/lib/useAppForm";
import { useFormDraft, useKeepDraft } from "@/lib/useFormDraft";
import { useFormPhotos } from "@/lib/useFormPhotos";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { FormPhotos } from "@/screens/receipts/FormPhotos";
import { ExpenseFields } from "./ExpenseFields";
import { type ExpenseFormInput, emptyExpenseForm, expenseFormOf, expenseFormSchema } from "./expenseForm";

/** M-10, for a new expense. `photo` is the ID of a receipt that was just taken for it. */
export function NewExpenseScreen({ photo }: { photo: string | undefined }) {
  const { t } = useTranslation("expenses");
  const today = useToday();
  const habits = useExpenseHabits(today);
  const payer = useCurrentMember();
  const receipt = useReceipt(photo);
  const title = t("form.titleNew");
  if (!habits || !payer || receipt.isLoading) return <Waiting title={title} />;
  const start = emptyExpenseForm({ today, method: habits.lastMethod, paidBy: payer.userId });
  // Somebody who comes back to this address must not take the photo away from its record.
  const free = receipt.data?.linkedTo === null ? receipt.data : null;
  return (
    <ExpenseForm
      title={title}
      original={null}
      start={start}
      categories={habits.categories}
      photos={{ added: free ? [free] : [] }}
    />
  );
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
  return (
    <ExpenseForm
      title={title}
      original={expense}
      start={expenseFormOf(expense)}
      categories={habits.categories}
      photos={{ linked: detail.data?.receipts ?? [] }}
    />
  );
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
  photos: Parameters<typeof useFormPhotos>[0];
};

function ExpenseForm({ title, original, start, categories, photos: startPhotos }: Props) {
  const { t } = useTranslation("expenses");
  const photos = useFormPhotos(startPhotos);
  const today = useToday();
  const goBack = useGoBack();
  const navigate = useNavigate();
  const formId = useId();
  const isNew = original === null;
  const draft = useFormDraft("expense", { isNew, today });
  const id = original?.id ?? draft.id;
  // Sync can bring a newer version while the form is open.
  const [basedOn] = useState(original?.updatedAt);
  const save = useSaveExpense({
    original,
    basedOn,
    photos: photos.changes,
    onAddAnother: () => void navigate({ to: "/expenses/new", search: {} }),
  });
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
        <FormPhotos state={photos} />
      </form>
      <UnsavedChangesGuard when={!isNew && (isDirty || photos.isChanged) && !save.isSuccess} />
    </StackShell>
  );
}
