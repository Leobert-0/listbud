import type { Result } from "@listbud/domain";
import { toast } from "@listbud/ui";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { queryKeys } from "./queries";

type Work = () => Promise<Result<unknown>>;

/** After a change to one kind of record. Everything that is worked out from it goes too. */
export function useRefresh(changed: QueryKey) {
  const queryClient = useQueryClient();
  /**
   * With `whenShown`, the screen that comes next opens with the old numbers and then changes.
   * That is what lets the badge and the total move after a payment.
   */
  return useCallback(
    async ({ whenShown = false } = {}) => {
      const keys = [changed, queryKeys.ledger.all];
      // A screen that is still loading for the first time may have read the old records, and is not asked twice.
      if (!whenShown) await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
      const refetchType = whenShown ? "none" : "active";
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey, refetchType })));
      // The reminders of a paid bill must go also when no other screen comes. Nothing on this screen waits for that.
      void queryClient
        .cancelQueries({ queryKey: queryKeys.reminders.all })
        .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.reminders.all }));
    },
    [changed, queryClient],
  );
}

/** Does it at once and offers Undo. A failure says why, in the same place. */
export function useWithUndo(changed: QueryKey) {
  const { t } = useTranslation(["common", "errors"]);
  const refresh = useRefresh(changed);
  const attempt = async (work: Work): Promise<boolean> => {
    const result = await work();
    if (result.ok) await refresh();
    else toast.error(t(result.error.messageKey));
    return result.ok;
  };
  const offerUndo = (message: string, undo: Work) =>
    toast(message, { action: { label: t("action.undo"), onClick: () => void attempt(undo) } });
  return {
    offerUndo,
    run: async (message: string, work: Work, undo: Work) => {
      if (await attempt(work)) offerUndo(message, undo);
    },
  };
}
