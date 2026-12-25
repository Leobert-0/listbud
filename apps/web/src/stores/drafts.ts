import type { LocalDate } from "@listbud/domain";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BillFormInput } from "@/screens/bills/billForm";
import type { ExpenseFormInput } from "@/screens/expenses/expenseForm";
import { deviceStorage } from "./deviceStorage";

type DraftValues = { bill: BillFormInput; expense: ExpenseFormInput };
export type DraftName = keyof DraftValues;
export type Draft<Name extends DraftName> = {
  /** It is only offered on this day. */
  day: LocalDate;
  /** The ID the record will get, so that saving it again after a crash does not add it twice. */
  id: string;
  values: DraftValues[Name];
};

type Drafts = {
  drafts: { [Name in DraftName]?: Draft<Name> };
  keep: <Name extends DraftName>(name: Name, draft: Draft<Name>) => void;
  forget: (name: DraftName) => void;
};

/** New records that were typed and not saved. They are on the device, because Android can close the app at any time. */
export const useDrafts = create<Drafts>()(
  persist(
    (set) => ({
      drafts: {},
      keep: (name, draft) => set(({ drafts }) => ({ drafts: { ...drafts, [name]: draft } })),
      forget: (name) => set(({ drafts }) => ({ drafts: { ...drafts, [name]: undefined } })),
    }),
    { name: "listbud-drafts", storage: deviceStorage, skipHydration: true },
  ),
);

/** Call this before the first render, or a form opens without its draft. */
export async function loadDrafts(): Promise<void> {
  await useDrafts.persist.rehydrate();
}
