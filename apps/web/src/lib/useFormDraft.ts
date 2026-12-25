import { type LocalDate, newId } from "@listbud/domain";
import { useEffect, useState } from "react";
import type { UseFormSubscribe } from "react-hook-form";
import { type Draft, type DraftName, useDrafts } from "@/stores/drafts";

/** What a form for a new record starts with: the draft of today, if there is one. `isNew` is false for an edit. */
export function useFormDraft<Name extends DraftName>(
  name: Name,
  { isNew, today }: { isNew: boolean; today: LocalDate },
) {
  const forgetDraft = useDrafts((state) => state.forget);
  const [kept, setKept] = useState(() => {
    const draft = useDrafts.getState().drafts[name] as Draft<Name> | undefined;
    return isNew && draft?.day === today ? draft : null;
  });
  // Made once, so that a second try after a failure does not add the record twice.
  const [id, setId] = useState(() => kept?.id ?? newId());
  return {
    id,
    values: kept?.values ?? null,
    /** After saving, or when the person chose to leave it. */
    forget: () => {
      if (isNew) forgetDraft(name);
    },
    /** The next record is another one: with the old ID it could replace a record that was saved just before a crash. */
    startOver: () => {
      forgetDraft(name);
      setKept(null);
      setId(newId());
    },
  };
}

type Options<Name extends DraftName> = {
  id: string;
  isNew: boolean;
  today: LocalDate;
  subscribe: UseFormSubscribe<Draft<Name>["values"]>;
};

/** Keeps every change of the form, so that closing the app costs nothing. */
export function useKeepDraft<Name extends DraftName>(name: Name, { id, isNew, today, subscribe }: Options<Name>): void {
  const keep = useDrafts((state) => state.keep);
  useEffect(() => {
    if (!isNew) return;
    return subscribe({
      formState: { values: true, isDirty: true },
      callback: ({ values, isDirty }) => {
        if (isDirty) keep(name, { day: today, id, values });
      },
    });
  }, [subscribe, name, id, isNew, today, keep]);
}
