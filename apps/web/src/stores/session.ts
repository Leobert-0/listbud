import type { Member } from "@listbud/domain";
import { create } from "zustand";
import type { BillFilter } from "@/screens/bills/billFilter";
import type { ExpensesSearch } from "@/screens/expenses/expenseFilter";
import type { ExpenseDraft } from "@/screens/expenses/expenseForm";

/** The filters of every tab, as they are in the address. */
export type TabSearch = ExpensesSearch & { status?: Exclude<BillFilter, "all"> | undefined };

type Session = {
  signedIn: boolean;
  setSignedIn: (signedIn: boolean) => void;
  /** In sample mode there is no sign-in, so the person using the app is the sample member with this role. */
  sampleRole: Member["role"];
  setSampleRole: (role: Member["role"]) => void;
  /** A new expense that was not saved. It is offered again on the same day. Item 25 keeps it on the device. */
  expenseDraft: ExpenseDraft | null;
  setExpenseDraft: (draft: ExpenseDraft | null) => void;
  /** The filters a tab had when the person left it, by its path. */
  tabSearch: Readonly<Record<string, TabSearch>>;
  keepTabSearch: (path: string, search: TabSearch) => void;
};

/** Not saved: it starts again with the app. Item 47 adds the signed-in person. */
export const useSession = create<Session>()((set) => ({
  signedIn: false,
  setSignedIn: (signedIn) => set({ signedIn }),
  sampleRole: "owner",
  setSampleRole: (sampleRole) => set({ sampleRole }),
  expenseDraft: null,
  setExpenseDraft: (expenseDraft) => set({ expenseDraft }),
  tabSearch: {},
  keepTabSearch: (path, search) => set(({ tabSearch }) => ({ tabSearch: { ...tabSearch, [path]: search } })),
}));
