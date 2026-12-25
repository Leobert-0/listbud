import type { Category, Repositories } from "@listbud/data";
import type { AppError, CategoryKind, HouseholdInput, LocalDate, Member, Result } from "@listbud/domain";
import {
  billPeriodId,
  billSummaries,
  builtInCategories,
  type CategoryDefinition,
  categoryIconNames,
  firstDayOf,
  ledgerEntries,
  monthOf,
  monthsUpTo,
  monthTotals,
  nextDue,
  sameDaysLastMonth,
  stillToPay,
} from "@listbud/ledger";
import type { CategoryIcon, PickerCategory } from "@listbud/ui";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import type { BillToSave } from "@/screens/bills/billForm";
import { useSession } from "@/stores/session";

const MONTHS_ON_HOME = 6;
const LATEST_EXPENSES = 3;

export type CategoryLookup = (id: string) => { name: string; icon: CategoryIcon };

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppError;
  }
}

/** One factory. A mutation invalidates the `all` of what it changed, and ledger.all. */
export const queryKeys = {
  household: { all: ["household"] },
  members: { all: ["members"] },
  categories: { all: ["categories"] },
  bills: { all: ["bills"], one: (id: string) => ["bills", id] },
  /** Everything that is worked out from several kinds of records. */
  ledger: {
    all: ["ledger"],
    bills: (today: LocalDate) => ["ledger", "bills", today],
    home: (today: LocalDate) => ["ledger", "home", today],
  },
} as const;

/** A query fails by throwing. The error is an AppError, so a screen can show t(error.messageKey). */
function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw result.error;
  return result.data;
}

export const membersQuery = (repositories: Repositories) =>
  queryOptions({
    queryKey: queryKeys.members.all,
    queryFn: async () => unwrap(await repositories.members.list()),
  });

/** Until there is a sign-in, the session chooses the person by role. */
export const findCurrentMember = (members: readonly Member[], role: Member["role"]): Member | undefined =>
  members.find((member) => member.role === role);

export function useHousehold() {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.household.all,
    queryFn: async () => unwrap(await repositories.households.current()),
  });
}

/** The person who is using the app. */
export function useCurrentMember(): Member | undefined {
  const role = useSession((state) => state.sampleRole);
  const members = useQuery(membersQuery(useRepositories()));
  return members.data && findCurrentMember(members.data, role);
}

export function useCreateHousehold() {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async (input: HouseholdInput) => unwrap(await repositories.households.create(input)),
    // Everything in the cache belongs to the household before.
    onSuccess: () => queryClient.clear(),
  });
}

/** The built-in categories, and the household's own. Hidden ones are included, because old records still use them. */
function useCategories() {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: async () => unwrap(await repositories.categories.list()),
  });
}

function useCategoryNames(): (category: Category) => { name: string; icon: CategoryIcon } {
  const { t } = useTranslation(["common", "categories"]);
  return (category) => ({
    name: category.nameKey ? t(category.nameKey) : (category.customName ?? ""),
    icon: categoryIconNames.find((name) => name === category.icon) ?? "package",
  });
}

export type FormCategory = PickerCategory & {
  /** What a new bill of this kind starts with. */
  bill: CategoryDefinition["bill"];
  usageUnit: CategoryDefinition["usageUnit"];
};

/** For a form: without the hidden ones, but with the one that the record already has. Undefined while loading. */
export function useFormCategories(kind: CategoryKind, chosenId?: string): FormCategory[] | undefined {
  const categories = useCategories();
  const describe = useCategoryNames();
  return categories.data
    ?.filter((category) => category.id === chosenId || (category.kind === kind && !category.hidden))
    .map((category) => {
      const definition: CategoryDefinition | undefined = builtInCategories.find(({ id }) => id === category.id);
      return {
        id: category.id,
        ...describe(category),
        searchWords: definition ? [...definition.searchWords.en, ...definition.searchWords.fil] : [],
        bill: definition?.bill,
        usageUnit: definition?.usageUnit,
      };
    });
}

export function useCategoryLookup(): CategoryLookup {
  const { t } = useTranslation(["common", "categories"]);
  const categories = useCategories();
  const describe = useCategoryNames();
  return (id) => {
    const category = categories.data?.find((candidate) => candidate.id === id);
    // A deleted category shows as Other.
    return category ? describe(category) : { name: t("categories:other.name"), icon: "package" };
  };
}

/** Everything on Home, worked out from one reading of the records. */
export function useHome(today: LocalDate) {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.home(today),
    queryFn: async () => {
      const months = monthsUpTo(today, MONTHS_ON_HOME);
      const from = firstDayOf(months[0] ?? monthOf(today));
      const [billList, periodList, paymentList, expenseList] = await Promise.all([
        repositories.bills.list(),
        repositories.billPeriods.listByDueDate(),
        repositories.payments.list(),
        repositories.expenses.list({ from, to: today }),
      ]);
      const bills = unwrap(billList);
      const payments = unwrap(paymentList);
      const expenses = unwrap(expenseList);
      const summaries = billSummaries({ bills, periods: unwrap(periodList), payments, today });
      const entries = ledgerEntries({ bills, payments, expenses, from, to: today });
      return {
        hasBills: bills.length > 0,
        next: nextDue(summaries, today),
        /** Bills of this month, and older ones that are still overdue. */
        monthBills: summaries.filter(
          ({ period, status }) => monthOf(period.dueOn) === monthOf(today) || status === "overdue",
        ),
        months: monthTotals(entries, months),
        sameDaysLastMonth: sameDaysLastMonth(entries, today),
        latestExpenses: expenses.slice(0, LATEST_EXPENSES),
      };
    },
  });
}

/** Every bill with its status, in the order of the list. The Bills tab and its number read it once, together. */
const billsQuery = (repositories: Repositories, today: LocalDate) =>
  queryOptions({
    queryKey: queryKeys.ledger.bills(today),
    queryFn: async () => {
      const [bills, periods, payments] = await Promise.all([
        repositories.bills.list(),
        repositories.billPeriods.listByDueDate(),
        repositories.payments.list(),
      ]);
      const summaries = billSummaries({
        bills: unwrap(bills),
        periods: unwrap(periods),
        payments: unwrap(payments),
        today,
      });
      return { summaries, toPay: stillToPay(summaries, today) };
    },
  });

export const useBills = (today: LocalDate) => useQuery(billsQuery(useRepositories(), today));

export function useOverdueCount(today: LocalDate): number {
  const count = useQuery({
    ...billsQuery(useRepositories(), today),
    select: ({ summaries }) => summaries.filter(({ status }) => status === "overdue").length,
  });
  return count.data ?? 0;
}

export function useBill(id: string) {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.bills.one(id),
    queryFn: async () => unwrap(await repositories.bills.get(id)),
  });
}

export function useSaveBill(today: LocalDate) {
  const { bills, billPeriods } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async ({ input, firstAmountCentavos }: BillToSave) => {
      const bill = unwrap(await bills.save(input));
      unwrap(await bills.ensurePeriods(today));
      if (firstAmountCentavos !== null) {
        const first = billPeriodId(bill.id, bill.recurrence.firstDueOn);
        unwrap(await billPeriods.setAmount(first, { amountCentavos: firstAmountCentavos, usage: null }));
      }
      return bill;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.bills.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ledger.all }),
      ]),
  });
}
