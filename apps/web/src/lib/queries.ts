import type { Repositories } from "@listbud/data";
import {
  type AppError,
  type HouseholdInput,
  type LocalDate,
  type Member,
  type Result,
  sumCentavos,
} from "@listbud/domain";
import { billStatus } from "@listbud/ledger";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRepositories } from "@/providers/DataProvider";
import { useSession } from "@/stores/session";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppError;
  }
}

/** One factory. A mutation invalidates the `all` of what it changed, and ledger.all. */
export const queryKeys = {
  household: { all: ["household"] },
  members: { all: ["members"] },
  /** Everything that is worked out from several kinds of records. */
  ledger: { all: ["ledger"], overdueCount: (today: LocalDate) => ["ledger", "overdue-count", today] },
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

export function useOverdueCount(today: LocalDate): number {
  const repositories = useRepositories();
  const count = useQuery({
    queryKey: queryKeys.ledger.overdueCount(today),
    queryFn: async () => {
      const [periods, payments] = await Promise.all([
        repositories.billPeriods.listByDueDate({ to: today }),
        repositories.payments.list(),
      ]);
      const allPayments = unwrap(payments);
      return unwrap(periods).filter((period) => {
        const paid = allPayments.filter((payment) => payment.billPeriodId === period.id);
        const paidCentavos = sumCentavos(paid.map((payment) => payment.amountCentavos));
        return billStatus({ ...period, paidCentavos, today }) === "overdue";
      }).length;
    },
  });
  return count.data ?? 0;
}
