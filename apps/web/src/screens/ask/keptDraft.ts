import { type AskDraft, askDraftSchema } from "@listbud/agent";
import { newId } from "@listbud/domain";
import { useEffect, useState } from "react";
import type { FieldValues, UseFormSubscribe } from "react-hook-form";
import { z } from "zod";
import type { BillFormInput } from "@/screens/bills/billForm";
import type { ExpenseFormInput } from "@/screens/expenses/expenseForm";

const keptSchema = z.object({
  /** The ID that the record will get, so that saving it again after a failure does not add it twice. */
  id: z.string(),
  /** Everything on the form, after the first change. */
  values: z.record(z.string(), z.unknown()),
});

/** The form of an answer in the saved conversation: what Ask filled in, and what the person changed. */
export function readDraft(draft: unknown): { asked: AskDraft; kept: z.infer<typeof keptSchema> | null } | null {
  const asked = askDraftSchema.safeParse(draft);
  if (!asked.success) return null;
  const kept = z.object({ kept: keptSchema }).safeParse(draft);
  return { asked: asked.data, kept: kept.success ? kept.data.kept : null };
}

/** The values of a form that was changed before. They were written by the same form. */
export const keptValues = <Values extends BillFormInput | ExpenseFormInput>(
  start: Values,
  kept: { values: Record<string, unknown> } | null,
): Values => ({ ...start, ...(kept?.values as Partial<Values> | undefined) });

type Options<Values extends FieldValues> = {
  asked: AskDraft;
  id: string;
  subscribe: UseFormSubscribe<Values>;
  onChange: (draft: unknown) => void;
};

/** Keeps every change in the conversation, so that closing the sheet or the app costs nothing. */
export function useKeepInAnswer<Values extends FieldValues>({ asked, id, subscribe, onChange }: Options<Values>): void {
  // The first ones stay good: `asked` and `onChange` are about one answer.
  const [keep] = useState(() => (values: Values) => onChange({ ...asked, kept: { id, values } }));
  useEffect(
    () =>
      subscribe({
        formState: { values: true, isDirty: true },
        callback: ({ values, isDirty }) => {
          if (isDirty) keep(values);
        },
      }),
    [subscribe, keep],
  );
}

export const useDraftId = (kept: { id: string } | null) => useState(() => kept?.id ?? newId())[0];
