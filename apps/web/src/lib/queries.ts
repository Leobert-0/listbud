import type { Category, ExpenseFilter, Repositories } from "@listbud/data";
import type { AppError, CategoryKind, ClockTime, HouseholdInput, LocalDate, Member, Result } from "@listbud/domain";
import {
  billSummaries,
  budgetUse,
  builtInCategories,
  type CategoryDefinition,
  categoryIconNames,
  firstDayOf,
  ledgerEntries,
  monthOf,
  monthsUpTo,
  monthTotals,
  nextDue,
  remindersOn,
  sameDaysLastMonth,
  stillToPay,
} from "@listbud/ledger";
import type { CategoryIcon, PickerCategory } from "@listbud/ui";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { useSession } from "@/stores/session";

const MONTHS_ON_HOME = 6;
const LATEST_EXPENSES = 3;

type NamedCategory = { name: string; icon: CategoryIcon; usageUnit: CategoryDefinition["usageUnit"] };
export type CategoryLookup = (id: string) => NamedCategory;

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppError;
  }
}

/** One factory. A mutation invalidates the `all` of what it changed, and ledger.all. */
export const queryKeys = {
  household: { all: ["household"] },
  /** What the server and this device have. Never kept: the next screen asks again. */
  connection: ["connection"],
  members: { all: ["members"], me: ["members", "me"] },
  categories: { all: ["categories"] },
  bills: { all: ["bills"], one: (id: string) => ["bills", id] },
  expenses: {
    all: ["expenses"],
    list: (filter: ExpenseFilter) => ["expenses", "list", filter],
    one: (id: string) => ["expenses", "one", id],
    habits: (today: LocalDate) => ["expenses", "habits", today],
  },
  receipts: { all: ["receipts"], one: (id: string) => ["receipts", id] },
  /** Worked out from the bills too, but not under `ledger`: the phone needs the new plan at once. See useRefresh(). */
  reminders: { all: ["reminders"], plan: (today: LocalDate, time: ClockTime) => ["reminders", "plan", today, time] },
  /** Records that two people changed. */
  conflicts: ["conflicts"],
  /** What this phone allows. No record changes it. */
  notificationPermission: ["device", "notifications"],
  /** Everything that is worked out from several kinds of records. */
  ledger: {
    all: ["ledger"],
    bills: (today: LocalDate) => ["ledger", "bills", today],
    bill: (id: string, today: LocalDate) => ["ledger", "bill", id, today],
    home: (today: LocalDate) => ["ledger", "home", today],
    payments: ["ledger", "payments"],
    spending: (today: LocalDate) => ["ledger", "spending", today],
    receipts: ["ledger", "receipts"],
    ask: (today: LocalDate) => ["ledger", "ask", today],
    names: ["ledger", "names"],
  },
} as const;

/** A query fails by throwing. The error is an AppError, so a screen can show t(error.messageKey). */
export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw result.error;
  return result.data;
}

export const membersQuery = (repositories: Repositories) =>
  queryOptions({
    queryKey: queryKeys.members.all,
    queryFn: async () => unwrap(await repositories.members.list()),
  });

export const currentUserQuery = (repositories: Repositories) =>
  queryOptions({
    queryKey: queryKeys.members.me,
    queryFn: async () => unwrap(await repositories.members.currentUserId()),
  });

/** Before the first sign-in, and in the sample household, the session chooses the person by role. */
export const findCurrentMember = (
  members: readonly Member[],
  userId: string | null,
  role: Member["role"],
): Member | undefined => members.find((member) => (userId === null ? member.role === role : member.userId === userId));

export const householdQuery = (repositories: Repositories) =>
  queryOptions({
    queryKey: queryKeys.household.all,
    queryFn: async () => unwrap(await repositories.households.current()),
  });

export const useHousehold = () => useQuery(householdQuery(useRepositories()));

export const useMembers = () => useQuery(membersQuery(useRepositories()));

/** The person who is using the app. */
export function useCurrentMember(): Member | undefined {
  const role = useSession((state) => state.sampleRole);
  const members = useMembers();
  const user = useQuery(currentUserQuery(useRepositories()));
  return members.data && user.data !== undefined ? findCurrentMember(members.data, user.data, role) : undefined;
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
export const categoriesQuery = (repositories: Repositories) =>
  queryOptions({
    queryKey: queryKeys.categories.all,
    queryFn: async () => unwrap(await repositories.categories.list()),
  });
export const useCategories = () => useQuery(categoriesQuery(useRepositories()));

const definitionOf = (id: string): CategoryDefinition | undefined =>
  builtInCategories.find((category) => category.id === id);

export function useCategoryNames(): (category: Category) => NamedCategory {
  const { t } = useTranslation(["common", "categories"]);
  return (category) => ({
    name: category.nameKey ? t(category.nameKey) : (category.customName ?? ""),
    icon: categoryIconNames.find((name) => name === category.icon) ?? "package",
    usageUnit: definitionOf(category.id)?.usageUnit,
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
      const definition = definitionOf(category.id);
      return {
        id: category.id,
        ...describe(category),
        searchWords: definition ? [...definition.searchWords.en, ...definition.searchWords.fil] : [],
        bill: definition?.bill,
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
    return category ? describe(category) : { name: t("categories:other.name"), icon: "package", usageUnit: undefined };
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
      const [billList, periodList, paymentList, expenseList, categoryList, budgetList] = await Promise.all([
        repositories.bills.list(),
        repositories.billPeriods.listByDueDate(),
        repositories.payments.list(),
        repositories.expenses.list({ from, to: today }),
        repositories.categories.list(),
        repositories.budgets.list(),
      ]);
      const bills = unwrap(billList);
      const payments = unwrap(paymentList);
      const expenses = unwrap(expenseList);
      const summaries = billSummaries({ bills, periods: unwrap(periodList), payments, today });
      const entries = ledgerEntries({ bills, payments, expenses, from, to: today });
      return {
        hasBills: bills.length > 0,
        next: nextDue(summaries, today),
        /** For a phone or a browser that shows no notifications. */
        remindersToday: remindersOn(summaries, today),
        /** Bills of this month, and older ones that are still overdue. */
        monthBills: summaries.filter(
          ({ period, status }) => monthOf(period.dueOn) === monthOf(today) || status === "overdue",
        ),
        months: monthTotals(entries, months),
        sameDaysLastMonth: sameDaysLastMonth(entries, today),
        /** Only those that are nearly used up, or passed. */
        budgets: budgetUse(unwrap(budgetList), entries, {
          month: monthOf(today),
          categoryIds: new Set(unwrap(categoryList).map(({ id }) => id)),
        }).filter(({ state }) => state !== "normal"),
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
