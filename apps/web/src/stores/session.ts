import type { Member } from "@listbud/domain";
import { create } from "zustand";
import type { BillFilter } from "@/screens/bills/billFilter";
import type { ExpensesSearch } from "@/screens/expenses/expenseFilter";
import type { ReceiptsSearch } from "@/screens/receipts/receiptFilter";
import type { ReportsSearch } from "@/screens/reports/reportSearch";

/** The filters of every tab, as they are in the address. */
export type TabSearch = ExpensesSearch &
  ReceiptsSearch &
  ReportsSearch & { status?: Exclude<BillFilter, "all"> | undefined };

type Session = {
  signedIn: boolean;
  setSignedIn: (signedIn: boolean) => void;
  /** In sample mode there is no sign-in, so the person using the app is the sample member with this role. */
  sampleRole: Member["role"];
  setSampleRole: (role: Member["role"]) => void;
  /** How many rows of a long list were shown, so that coming back finds the same place. `of` is its filter. */
  rowsShown: Readonly<Record<string, { of: string; count: number }>>;
  keepRowsShown: (list: string, of: string, count: number) => void;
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
  rowsShown: {},
  keepRowsShown: (list, of, count) => set(({ rowsShown }) => ({ rowsShown: { ...rowsShown, [list]: { of, count } } })),
  tabSearch: {},
  keepTabSearch: (path, search) => set(({ tabSearch }) => ({ tabSearch: { ...tabSearch, [path]: search } })),
}));
