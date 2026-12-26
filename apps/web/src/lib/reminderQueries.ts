import type { LocalDate } from "@listbud/domain";
import { billSummaries, planReminders } from "@listbud/ledger";
import { useQuery } from "@tanstack/react-query";
import { useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";
import { queryKeys, unwrap } from "./queries";

/** The reminders that are still to come, and the unpaid bills they are about. */
export function useReminderPlan(today: LocalDate) {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.reminders.plan(today),
    queryFn: async () => {
      const [bills, periods, payments] = await Promise.all([
        repositories.bills.list(),
        repositories.billPeriods.listByDueDate(),
        repositories.payments.list(),
      ]);
      const unpaid = billSummaries({
        bills: unwrap(bills),
        periods: unwrap(periods),
        payments: unwrap(payments),
        today,
      }).filter(({ status }) => status !== "paid");
      return { unpaid, coming: planReminders({ summaries: unpaid, now: new Date() }) };
    },
  });
}

export function useNotificationPermission() {
  const { notifications } = useDevice();
  return useQuery({
    queryKey: queryKeys.notificationPermission,
    queryFn: async () => unwrap(await notifications.permission()),
  });
}
