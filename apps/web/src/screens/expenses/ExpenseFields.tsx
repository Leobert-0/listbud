import { EXPENSE_NOTE_MAX, type LocalDate, MERCHANT_MAX } from "@listbud/domain";
import {
  AmountField,
  CategoryPicker,
  ChipGroup,
  DateField,
  Field,
  Input,
  MethodPicker,
  MoreDetails,
  Textarea,
} from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { type FormCategory, useMembers } from "@/lib/queries";
import type { AppForm } from "@/lib/useAppForm";
import { usePreferences } from "@/stores/preferences";
import type { ExpenseFormInput, ExpenseFormValues } from "./expenseForm";

type Props = {
  form: AppForm<ExpenseFormInput, ExpenseFormValues>;
  categories: readonly FormCategory[];
  today: LocalDate;
  autoFocus: boolean;
  /** Marks what is still empty with these words. For a form that Ask filled in. */
  emptyMark?: string | undefined;
};

export function ExpenseFields({ form, categories, today, autoFocus, emptyMark }: Props) {
  const { t } = useTranslation("expenses");
  const { set, text, errorOf } = form;
  const { amountCentavos, categoryId, spentOn } = form.watch();
  return (
    <>
      <div data-field="amountCentavos">
        <AmountField
          label={t("form.amount")}
          value={amountCentavos}
          onChange={(amount) => set("amountCentavos", amount)}
          helper={amountCentavos === null ? emptyMark : undefined}
          error={errorOf("amountCentavos")}
          autoFocus={autoFocus}
        />
      </div>
      <div data-field="categoryId">
        <CategoryPicker
          label={t("form.category")}
          categories={categories}
          value={categoryId || null}
          onChange={(id) => set("categoryId", id)}
          helper={categoryId === "" ? emptyMark : undefined}
          error={errorOf("categoryId")}
        />
      </div>
      <div data-field="spentOn">
        <DateField
          label={t("form.date")}
          value={spentOn || null}
          today={today}
          max={today}
          onChange={(date) => set("spentOn", date)}
          helper={spentOn === "" ? emptyMark : undefined}
          error={errorOf("spentOn")}
        />
      </div>
      <Field label={t("form.merchant")} optional error={errorOf("merchant")}>
        {(control) => <Input {...control} {...text("merchant")} maxLength={MERCHANT_MAX} autoComplete="off" />}
      </Field>
      <Details form={form} />
    </>
  );
}

function Details({ form }: Pick<Props, "form">) {
  const { t } = useTranslation("expenses");
  const members = useMembers();
  const open = usePreferences((state) => state.detailsOpen.expense) ?? false;
  const setOpen = usePreferences((state) => state.setDetailsOpen);
  const { set, text, errorOf } = form;
  const { method = "cash", paidBy = null } = form.watch();
  return (
    <MoreDetails open={open} onOpenChange={(next) => setOpen("expense", next)}>
      <MethodPicker label={t("detail.method")} value={method} onChange={(next) => set("method", next)} />
      <ChipGroup
        label={t("detail.by")}
        options={(members.data ?? []).map(({ userId, displayName }) => ({ value: userId, label: displayName }))}
        value={paidBy}
        onChange={(userId) => set("paidBy", userId)}
      />
      <Field label={t("detail.note")} optional error={errorOf("note")}>
        {(control) => <Textarea {...control} {...text("note")} maxLength={EXPENSE_NOTE_MAX} />}
      </Field>
    </MoreDetails>
  );
}
