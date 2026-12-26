import type { Bill } from "@listbud/domain";
import { Button, ErrorNote, ListCard, Skeleton, toast } from "@listbud/ui";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { DraftLine } from "@/layout/DraftLine";
import { FormError } from "@/layout/FormError";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useBill, useSaveBill } from "@/lib/billQueries";
import { type FormCategory, useFormCategories } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFormDraft, useKeepDraft } from "@/lib/useFormDraft";
import { useFormPhotos } from "@/lib/useFormPhotos";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { FormPhotos } from "@/screens/receipts/FormPhotos";
import { usePreferences } from "@/stores/preferences";
import { BillFields } from "./BillFields";
import { billFormOf, billFormSchema, billToSave, emptyBillForm } from "./billForm";

/** M-06, for a new bill. */
export function NewBillScreen() {
  const { t } = useTranslation("bills");
  const categories = useFormCategories("bill");
  const title = t("form.titleNew");
  if (!categories) return <Waiting title={title} />;
  return <BillForm title={title} original={null} categories={categories} />;
}

/** M-06, for a bill that is there already. */
export function EditBillScreen({ billId }: { billId: string }) {
  const { t } = useTranslation(["bills", "errors"]);
  const bill = useBill(billId);
  const categories = useFormCategories("bill", bill.data?.categoryId);
  if (bill.isError) {
    return (
      <StackShell title={t("title")}>
        <ErrorNote message={t(bill.error.messageKey)} onRetry={() => void bill.refetch()} />
      </StackShell>
    );
  }
  if (!bill.data || !categories) return <Waiting title={bill.data?.name ?? ""} />;
  return <BillForm title={bill.data.name} original={bill.data} categories={categories} />;
}

function Waiting({ title }: { title: string }): ReactNode {
  return (
    <StackShell title={title}>
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </StackShell>
  );
}

type Props = { title: string; original: Bill | null; categories: readonly FormCategory[] };

function BillForm({ title, original, categories }: Props) {
  const { t } = useTranslation(["bills", "receipts"]);
  const today = useToday();
  const goBack = useGoBack();
  const formId = useId();
  const reminderDays = usePreferences((state) => state.reminderDays) ?? undefined;
  const isNew = original === null;
  const draft = useFormDraft("bill", { isNew, today });
  const id = original?.id ?? draft.id;
  const photos = useFormPhotos();
  // Sync can bring a newer version while the form is open.
  const [basedOn] = useState(original?.updatedAt);
  const save = useSaveBill(today, photos.changes, basedOn);
  const form = useAppForm({
    schema: billFormSchema,
    defaultValues: draft.values ?? (original ? billFormOf(original) : emptyBillForm(reminderDays)),
  });
  useKeepDraft("bill", { id, isNew, today, subscribe: form.subscribe });

  const submit = form.handleSubmit((values) => {
    const providers = categories.find((category) => category.id === values.categoryId)?.bill?.providers ?? [];
    save.mutate(billToSave(values, { id, original, providers, today }), {
      onSuccess: () => {
        draft.forget();
        toast(t("form.saved"));
        goBack({ saved: true });
      },
    });
  });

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
        {draft.values ? (
          <DraftLine
            onStartOver={() => {
              draft.startOver();
              form.reset(emptyBillForm(reminderDays));
            }}
          />
        ) : null}
        <BillFields
          form={form}
          categories={categories}
          isNew={isNew}
          today={today}
          // A bill that is there already has its photos by due date, on its own screen.
          photos={isNew ? <FormPhotos label={t("receipts:form.bill")} state={photos} /> : null}
        />
      </form>
      <UnsavedChangesGuard
        when={(form.formState.isDirty || photos.isChanged) && !save.isSuccess}
        onLeave={draft.forget}
      />
    </StackShell>
  );
}
