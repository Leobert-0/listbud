import { logError } from "@listbud/domain";
import { useEffect } from "react";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, useCurrentMember } from "./queries";
import { useRefresh } from "./useChange";
import { useToday } from "./useToday";

/**
 * Makes the coming bills when the app starts and when a new day begins, also when the phone slept through midnight.
 * A viewer may not add anything, so a viewer's phone leaves this to the others.
 */
export function useBillCycle(): void {
  const today = useToday();
  const { bills } = useRepositories();
  const refresh = useRefresh(queryKeys.bills.all);
  const role = useCurrentMember()?.role;
  const canAdd = role !== undefined && role !== "viewer";
  useEffect(() => {
    if (!canAdd) return;
    void bills.ensurePeriods(today).then((made) => {
      if (!made.ok) logError("[web/useBillCycle]", made.error);
      else if (made.data > 0) void refresh();
    });
  }, [bills, canAdd, refresh, today]);
}
