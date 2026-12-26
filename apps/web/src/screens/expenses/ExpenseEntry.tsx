import { type LocalDate, MERCHANT_MAX } from "@listbud/domain";
import {
  AmountField,
  Button,
  DateField,
  Field,
  FieldMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@listbud/ui";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useExpenseHabits, useSaveExpense } from "@/lib/expenseQueries";
import { type FormCategory, useCurrentMember } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";
import { useFormDraft, useKeepDraft } from "@/lib/useFormDraft";
import { type ExpenseFormInput, emptyExpenseForm, expenseFormSchema } from "./expenseForm";

const noPhotos = { added: [], removed: [] };

/** W-04: a row for one expense after another, without the mouse. Enter saves it. */
export function ExpenseEntry({ today }: { today: LocalDate }) {
  const habits = useExpenseHabits(today);
  const payer = useCurrentMember();
  if (!habits || !payer) return null;
  const start = emptyExpenseForm({ today, method: habits.lastMethod, paidBy: payer.userId });
  return <EntryRow start={start} categories={habits.categories} today={today} />;
}

type Props = { start: ExpenseFormInput; categories: readonly FormCategory[]; today: LocalDate };

function EntryRow({ start, categories, today }: Props) {
  const { t } = useTranslation("expenses");
  const formId = useId();
  const row = useRef<HTMLTableRowElement>(null);
  // The same draft as the form in the side panel, which takes the place of this row while it is open.
  const draft = useFormDraft("expense", { isNew: true, today });
  const save = useSaveExpense({ original: null, photos: noPhotos });
  const form = useAppForm({ schema: expenseFormSchema(today), defaultValues: draft.values ?? start });
  useKeepDraft("expense", { id: draft.id, isNew: true, today, subscribe: form.subscribe });
  const { set, text, errorOf } = form;
  const { amountCentavos, categoryId, spentOn } = form.watch();

  const submit = form.handleSubmit(({ amountCentavos: amount, ...values }) => {
    if (amount === null || save.isPending) return;
    save.mutate(
      { ...values, id: draft.id, amountCentavos: amount },
      {
        onSuccess: () => {
          toast(t("done.saved"));
          draft.startOver();
          // The next receipt is often from the same day.
          form.reset({ ...start, spentOn: values.spentOn });
          row.current?.querySelector("input")?.focus();
        },
      },
    );
  });

  return (
    <tr ref={row} className="border-b border-hairline align-top *:p-2">
      <td data-field="spentOn">
        <DateField
          inRow
          label={t("form.date")}
          value={spentOn || null}
          today={today}
          max={today}
          form={formId}
          onChange={(date) => set("spentOn", date)}
          error={errorOf("spentOn")}
        />
      </td>
      <td>
        <Field label={t("form.merchant")} optional hideLabel error={errorOf("merchant")}>
          {(control) => (
            <Input
              {...control}
              {...text("merchant")}
              form={formId}
              placeholder={t("form.merchant")}
              maxLength={MERCHANT_MAX}
              autoComplete="off"
              className="min-w-28"
            />
          )}
        </Field>
      </td>
      <td data-field="categoryId">
        {/* A new one for each expense, because a list remembers the letters typed in it for a second. */}
        <CategoryChoice
          key={draft.id}
          categories={categories}
          value={categoryId}
          onChange={(id) => set("categoryId", id)}
          error={errorOf("categoryId")}
        />
      </td>
      <td data-field="amountCentavos">
        <AmountField
          inRow
          label={t("form.amount")}
          value={amountCentavos}
          form={formId}
          onChange={(amount) => set("amountCentavos", amount)}
          error={errorOf("amountCentavos")}
        />
      </td>
      <td>
        <form id={formId} noValidate onSubmit={submit} aria-label={t("form.titleNew")} className="grid gap-1">
          <Button variant="slate" type="submit" loading={save.isPending} aria-label={t("form.save")}>
            {t("form.saveShort")}
          </Button>
          <FormError error={save.error} />
        </form>
      </td>
    </tr>
  );
}

type ChoiceProps = {
  categories: readonly FormCategory[];
  value: string;
  onChange: (id: string) => void;
  error: string | undefined;
};

/** A list, because typing the first letters in it chooses without opening it. */
function CategoryChoice({ categories, value, onChange, error }: ChoiceProps) {
  const { t } = useTranslation("expenses");
  const messageId = useId();
  return (
    <>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          aria-label={t("form.category")}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? messageId : undefined}
          className="min-w-32"
        >
          <SelectValue placeholder={t("form.category")} />
        </SelectTrigger>
        <SelectContent>
          {categories.map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldMessage id={messageId} error={error} />
    </>
  );
}
