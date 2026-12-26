import {
  ACCOUNT_LABEL_MAX,
  addDays,
  type Bill,
  type BillInput,
  billInputSchema,
  type Centavos,
  centavosSchema,
  type LocalDate,
  message,
  recurrenceSchema,
} from "@listbud/domain";
import { DEFAULT_REMINDER_DAYS, PERIODS_AHEAD_DAYS } from "@listbud/ledger";
import { z } from "zod";
import type { FormCategory } from "@/lib/queries";

const { name, categoryId, notes } = billInputSchema.shape;
const { firstDueOn, frequency } = recurrenceSchema.shape;

/** What is on the screen. An empty text means that nothing was chosen yet. */
export const billFormSchema = z
  .object({
    categoryId,
    name,
    amountCentavos: centavosSchema.nullable(),
    amountVaries: z.boolean(),
    firstDueOn,
    frequency,
    reminderDays: z.array(z.number()),
    accountLabel: z.string().trim().max(ACCOUNT_LABEL_MAX),
    notes,
  })
  .refine(
    ({ amountCentavos, amountVaries }) =>
      amountVaries ? amountCentavos !== 0 : amountCentavos !== null && amountCentavos > 0,
    // Without `when`, this waits until every other field is right, and the errors come one after the other.
    { ...message("errors:amount.aboveZero"), path: ["amountCentavos"], when: () => true },
  );
export type BillFormInput = z.input<typeof billFormSchema>;
export type BillFormValues = z.output<typeof billFormSchema>;

export function emptyBillForm(reminderDays: readonly number[] = DEFAULT_REMINDER_DAYS): BillFormInput {
  return {
    categoryId: "",
    name: "",
    amountCentavos: null,
    amountVaries: false,
    firstDueOn: "",
    frequency: "monthly",
    reminderDays: [...reminderDays],
    accountLabel: "",
    notes: "",
  };
}

/** What a new bill of this category starts with. */
export const usualFor = ({ usageUnit, bill }: FormCategory, ownReminderDays: readonly number[] | null) => ({
  amountVaries: usageUnit !== undefined,
  frequency: bill?.frequency ?? "monthly",
  reminderDays: [...(ownReminderDays ?? bill?.reminderDaysBefore ?? DEFAULT_REMINDER_DAYS)],
});

export function billFormOf(bill: Bill): BillFormInput {
  return {
    categoryId: bill.categoryId,
    name: bill.name,
    amountCentavos: bill.defaultAmountCentavos,
    amountVaries: bill.defaultAmountCentavos === null,
    firstDueOn: bill.recurrence.firstDueOn,
    frequency: bill.recurrence.frequency,
    reminderDays: bill.reminderDays,
    accountLabel: bill.accountLabel ?? "",
    notes: bill.notes,
  };
}

/** The first bill is made at once only when it is near enough, so only then can it have an amount of its own. */
export const isFirstBillNear = (firstDueOn: LocalDate, today: LocalDate): boolean =>
  firstDueOn <= addDays(today, PERIODS_AHEAD_DAYS);

type Context = {
  /** Made when the form opens, so that a second try after a failure does not add a second bill. */
  id: string;
  original: Bill | null;
  /** The company names that go with the category. */
  providers: readonly string[];
  today: LocalDate;
};

export type BillToSave = { input: BillInput; firstAmountCentavos: Centavos | null };

export function billToSave(values: BillFormValues, { id, original, providers, today }: Context): BillToSave {
  const { amountCentavos, amountVaries, accountLabel, firstDueOn, frequency, ...shared } = values;
  const namedProvider = providers.find((provider) => shared.name.toLowerCase().includes(provider.toLowerCase()));
  const sameCategory = original?.categoryId === shared.categoryId;
  const provider = namedProvider ?? (sameCategory ? original.provider : null);
  return {
    input: {
      ...shared,
      id,
      provider,
      defaultAmountCentavos: amountVaries ? null : amountCentavos,
      recurrence: { firstDueOn, frequency, lastDueOn: original?.recurrence.lastDueOn ?? null },
      accountLabel: accountLabel || null,
    },
    firstAmountCentavos: !original && amountVaries && isFirstBillNear(firstDueOn, today) ? amountCentavos : null,
  };
}
