import {
  type Centavos,
  centavosSchema,
  formatPesos,
  type LocalDate,
  type Member,
  message,
  newId,
  PAYMENT_NOTE_MAX,
  type PaymentMethod,
  paymentInputSchema,
  REFERENCE_MAX,
} from "@listbud/domain";
import { type BillSummary, balance, currentSummary } from "@listbud/ledger";
import {
  AmountField,
  Button,
  ChipGroup,
  DateField,
  ErrorNote,
  Field,
  Input,
  ListCard,
  MethodPicker,
  MoreDetails,
  Skeleton,
  Textarea,
} from "@listbud/ui";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ActionBand } from "@/layout/ActionBand";
import { FormError } from "@/layout/FormError";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useBillDetail, useRecordPayment } from "@/lib/billQueries";
import { useCurrentMember, useMembers } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFormPhotos } from "@/lib/useFormPhotos";
import { useGoBack } from "@/lib/useGoBack";
import { useToday } from "@/lib/useToday";
import { FormPhotos } from "@/screens/receipts/FormPhotos";
import { usePreferences } from "@/stores/preferences";
import { DueWords } from "./PeriodSummary";

const { method, note } = paymentInputSchema.shape;
const paymentFormSchema = (today: LocalDate) =>
  z.object({
    amountCentavos: centavosSchema.nullable().refine((amount) => (amount ?? 0) > 0, message("errors:amount.aboveZero")),
    paidOn: paymentInputSchema.shape.paidOn.refine((date) => date <= today, message("errors:date.future")),
    method,
    paidBy: z.string().nullable(),
    reference: z.string().trim().max(REFERENCE_MAX),
    note,
  });

type Props = { billId: string; due: LocalDate | undefined };

/** M-08 */
export function PayBillScreen({ billId, due }: Props) {
  const { t } = useTranslation(["bills", "errors"]);
  const today = useToday();
  const detail = useBillDetail(billId, today);
  const members = useMembers();
  const payer = useCurrentMember();
  const summaries = detail.data?.summaries ?? [];
  const summary = summaries.find(({ period }) => period.dueOn === due) ?? currentSummary(summaries);

  if (detail.isError || (detail.data && !summary)) {
    const problem = detail.error?.messageKey ?? "errors:record.notFound";
    return (
      <StackShell title={t("pay.action")}>
        <ErrorNote message={t(problem)} onRetry={() => void detail.refetch()} />
      </StackShell>
    );
  }
  if (!detail.data || !summary || !members.data || !payer) {
    return (
      <StackShell title={t("pay.action")}>
        <ListCard>
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </ListCard>
      </StackShell>
    );
  }
  return (
    <PaymentForm
      summary={summary}
      members={members.data}
      payer={payer}
      lastMethod={detail.data.lastMethod}
      today={today}
    />
  );
}

type FormProps = {
  summary: BillSummary;
  members: readonly Member[];
  payer: Member;
  lastMethod: PaymentMethod;
  today: LocalDate;
};

function PaymentForm({ summary, members, payer, lastMethod, today }: FormProps) {
  const { t } = useTranslation(["bills", "receipts"]);
  const { bill, period, paidCentavos } = summary;
  const left = balance(period.amountCentavos, paidCentavos);
  const formId = useId();
  // Made once, so that a second try after a failure does not record the payment twice.
  const [id] = useState(newId);
  const goBack = useGoBack();
  const photos = useFormPhotos();
  const record = useRecordPayment(period, photos.changes);
  const detailsOpen = usePreferences((state) => state.detailsOpen.payment) ?? false;
  const setDetailsOpen = usePreferences((state) => state.setDetailsOpen);
  const { set, text, errorOf, watch, handleSubmit, formState } = useAppForm({
    schema: paymentFormSchema(today),
    defaultValues: {
      amountCentavos: left || null,
      paidOn: today,
      method: lastMethod,
      paidBy: payer.userId,
      reference: "",
      note: "",
    },
  });
  const values = watch();

  const save = handleSubmit(({ amountCentavos, reference, ...fields }) => {
    if (amountCentavos === null) return;
    record.mutate(
      { ...fields, id, billPeriodId: period.id, amountCentavos, reference: reference || null },
      { onSuccess: () => goBack({ saved: true }) },
    );
  });

  return (
    <StackShell
      title={t("pay.action")}
      footer={
        <ActionBand>
          <FormError error={record.error} />
          <Button variant="primary" type="submit" form={formId} loading={record.isPending} className="w-full">
            {t("pay.save")}
          </Button>
        </ActionBand>
      }
    >
      <div className="grid gap-1">
        <h2 className="wrap-anywhere text-heading-md">{bill.name}</h2>
        <p>
          <DueWords summary={summary} today={today} />
        </p>
      </div>
      <form id={formId} noValidate onSubmit={save} className="grid gap-6">
        <div data-field="amountCentavos">
          <AmountField
            label={t("payment.amount")}
            value={values.amountCentavos}
            onChange={(amount) => set("amountCentavos", amount)}
            error={errorOf("amountCentavos")}
            {...useAmountHelper(values.amountCentavos, left)}
          />
        </div>
        <div data-field="paidOn">
          <DateField
            label={t("payment.date")}
            value={values.paidOn}
            today={today}
            max={today}
            onChange={(date) => set("paidOn", date)}
            error={errorOf("paidOn")}
          />
        </div>
        <MethodPicker
          label={t("payment.method")}
          value={values.method ?? lastMethod}
          onChange={(next) => set("method", next)}
        />
        <MoreDetails open={detailsOpen} onOpenChange={(open) => setDetailsOpen("payment", open)}>
          <ChipGroup
            label={t("payment.by")}
            options={members.map(({ userId, displayName }) => ({ value: userId, label: displayName }))}
            value={values.paidBy}
            onChange={(userId) => set("paidBy", userId)}
          />
          <Field label={t("payment.reference")} optional error={errorOf("reference")}>
            {(control) => (
              <Input
                {...control}
                {...text("reference")}
                maxLength={REFERENCE_MAX}
                className="font-mono"
                autoComplete="off"
              />
            )}
          </Field>
          <Field label={t("payment.note")} optional error={errorOf("note")}>
            {(control) => <Textarea {...control} {...text("note")} maxLength={PAYMENT_NOTE_MAX} />}
          </Field>
        </MoreDetails>
        <FormPhotos label={t("receipts:form.payment")} state={photos} />
      </form>
      <UnsavedChangesGuard when={(formState.isDirty || photos.isChanged) && !record.isSuccess} />
    </StackShell>
  );
}

/** What the amount means for the bill. A slip such as one zero too many shows here before it is saved. */
function useAmountHelper(amount: Centavos | null, left: Centavos | null): { helper?: string } {
  const { t } = useTranslation("bills");
  if (left === null) return { helper: t("pay.setsAmount") };
  if (!amount || amount === left) return {};
  return amount < left
    ? { helper: t("pay.leaves", { amount: formatPesos(left - amount) }) }
    : { helper: t("pay.more", { amount: formatPesos(amount - left) }) };
}
