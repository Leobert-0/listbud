import { track } from "@listbud/domain";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";

/** A tap on a reminder opens its bill at that due date. One about several bills, or about a bill that is gone, opens Bills. */
export function useReminderTaps(): void {
  const { notifications } = useDevice();
  const { billPeriods } = useRepositories();
  const navigate = useNavigate();
  useEffect(
    () =>
      notifications.onOpened(({ billPeriodId, daysBefore }) => {
        track("reminder_opened", { daysBefore });
        const open = async () => {
          const period = billPeriodId === null ? null : await billPeriods.get(billPeriodId);
          if (!period?.ok) return navigate({ to: "/bills" });
          const { billId, dueOn } = period.data;
          return navigate({ to: "/bills/$billId", params: { billId }, search: { due: dueOn } });
        };
        void open();
      }),
    [billPeriods, navigate, notifications],
  );
}
