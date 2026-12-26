import { ACCOUNT_LABEL_MAX, addDays, BILL_NOTES_MAX, type LocalDate } from "@listbud/domain";
import { dueDatesUntil } from "@listbud/ledger";
import {
  AmountField,
  CategoryPicker,
  ChipGroup,
  DateField,
  Field,
  Input,
  MoreDetails,
  ReminderPicker,
  RepeatPicker,
  Switch,
  Textarea,
} from "@listbud/ui";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";
import type { FormCategory } from "@/lib/queries";
import type { AppForm } from "@/lib/useAppForm";
import { usePreferences } from "@/stores/preferences";
import { type BillFormInput, type BillFormValues, isFirstBillNear, usualFor } from "./billForm";

/** Long enough for three yearly dates after the first one. */
const NEXT_DATES_DAYS = 1200;

type Props = {
  form: AppForm<BillFormInput, BillFormValues>;
  categories: readonly FormCategory[];
  isNew: boolean;
  today: LocalDate;
  /** The last field, under "More details". */
  photos: ReactNode;
  /** Marks what is still empty with these words. For a form that Ask filled in. */
  emptyMark?: string | undefined;
};

export function BillFields({ form, categories, isNew, today, photos, emptyMark }: Props) {
  const { t } = useTranslation("bills");
  const { set, text, errorOf, setValue } = form;
  const { dirtyFields } = form.formState;
  const values = form.watch();
  const ownReminderDays = usePreferences((state) => state.reminderDays);
  const { categoryId, name, firstDueOn, frequency } = values;
  const chosen = categories.find((category) => category.id === categoryId);
  const providers = chosen?.bill?.providers ?? [];

  /** A new bill starts with what is usual for the category. What the person changed stays as it is. */
  const chooseCategory = (id: string) => {
    const next = categories.find((category) => category.id === id);
    set("categoryId", id);
    if (!isNew || !next) return;
    if (name === "" || name === chosen?.name || providers.includes(name)) set("name", next.name);
    const usual = usualFor(next, ownReminderDays);
    if (!dirtyFields.amountVaries) setValue("amountVaries", usual.amountVaries);
    if (!dirtyFields.frequency) setValue("frequency", usual.frequency);
    if (!dirtyFields.reminderDays && next.bill) setValue("reminderDays", usual.reminderDays);
  };

  const recurrence = { frequency, firstDueOn, lastDueOn: null };
  const overdueCount =
    isNew && firstDueOn && firstDueOn < today ? dueDatesUntil(recurrence, addDays(today, -1)).length : 0;

  const dueHelp = () => {
    if (overdueCount > 0) return t("form.alreadyDue", { count: overdueCount });
    return firstDueOn ? t("form.firstDueOnHelp") : (emptyMark ?? t("form.firstDueOnHelp"));
  };

  return (
    <>
      <div data-field="categoryId">
        <CategoryPicker
          label={t("form.category")}
          categories={categories}
          value={categoryId || null}
          onChange={chooseCategory}
          helper={categoryId ? undefined : emptyMark}
          error={errorOf("categoryId")}
        />
      </div>

      <div className="grid gap-4">
        <Field label={t("form.name")} helper={name === "" ? emptyMark : undefined} error={errorOf("name")}>
          {(control) => <Input {...control} {...text("name")} autoComplete="off" />}
        </Field>
        {providers.length > 0 ? (
          <ChipGroup
            label={t("form.suggestions")}
            options={providers.map((provider) => ({ value: provider, label: provider }))}
            value={providers.includes(name) ? name : null}
            onChange={(provider) => set("name", provider)}
          />
        ) : null}
      </div>

      <AmountPart form={form} isNew={isNew} today={today} emptyMark={emptyMark} />

      <div data-field="firstDueOn">
        <DateField
          label={t("form.firstDueOn")}
          quickDays={false}
          value={firstDueOn || null}
          today={today}
          onChange={(date) => set("firstDueOn", date)}
          helper={dueHelp()}
          error={errorOf("firstDueOn")}
        />
      </div>
      <RepeatPicker
        label={t("form.repeat")}
        value={frequency}
        onChange={(next) => set("frequency", next)}
        nextDates={firstDueOn ? dueDatesUntil(recurrence, addDays(firstDueOn, NEXT_DATES_DAYS)).slice(1) : []}
      />
      <ReminderPicker
        label={t("form.reminders")}
        value={values.reminderDays}
        onChange={(days) => set("reminderDays", days)}
      />
      <Details form={form} photos={photos} />
    </>
  );
}

function AmountPart({ form, isNew, today, emptyMark }: Omit<Props, "categories" | "photos">) {
  const { t } = useTranslation("bills");
  const switchId = useId();
  const { amountCentavos, amountVaries, firstDueOn } = form.watch();
  // A bill that is far away gets its amount later, because nothing can hold it yet.
  const canHaveAmount = !amountVaries || (isNew && (!firstDueOn || isFirstBillNear(firstDueOn, today)));

  return (
    <div className="grid gap-3">
      {canHaveAmount ? (
        <div data-field="amountCentavos">
          <AmountField
            label={t("form.amount")}
            optional={amountVaries}
            value={amountCentavos}
            onChange={(amount) => form.set("amountCentavos", amount)}
            error={form.errorOf("amountCentavos")}
            helper={amountVaries ? t("form.amountFirst") : amountCentavos === null ? emptyMark : undefined}
          />
        </div>
      ) : (
        <p className="text-body">{t("form.amountLater")}</p>
      )}
      <div className="flex min-h-12 items-center justify-between gap-4">
        <label htmlFor={switchId} className="flex min-h-12 flex-1 items-center text-body text-ink">
          {t("form.amountVaries")}
        </label>
        <Switch
          id={switchId}
          checked={amountVaries}
          onCheckedChange={(varies) => {
            form.set("amountVaries", varies);
            form.clearErrors("amountCentavos");
          }}
        />
      </div>
    </div>
  );
}

function Details({ form, photos }: Pick<Props, "form" | "photos">) {
  const { t } = useTranslation("bills");
  const open = usePreferences((state) => state.detailsOpen.bill) ?? false;
  const setOpen = usePreferences((state) => state.setDetailsOpen);
  const { text, errorOf } = form;
  return (
    <MoreDetails open={open} onOpenChange={(next) => setOpen("bill", next)}>
      <Field
        label={t("form.accountLabel")}
        optional
        helper={t("form.accountLabelHelp")}
        error={errorOf("accountLabel")}
      >
        {(control) => <Input {...control} {...text("accountLabel")} maxLength={ACCOUNT_LABEL_MAX} autoComplete="off" />}
      </Field>
      <Field label={t("form.notes")} optional error={errorOf("notes")}>
        {(control) => <Textarea {...control} {...text("notes")} maxLength={BILL_NOTES_MAX} />}
      </Field>
      {photos}
    </MoreDetails>
  );
}
