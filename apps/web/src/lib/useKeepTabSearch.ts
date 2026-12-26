import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { findTab } from "@/layout/tabs";
import { useSession } from "@/stores/session";
import { useTabSearch } from "./useTabSearch";

/** Coming back to a tab finds the filters it had, in both layouts. */
export function useKeepTabSearch(): void {
  const to = useRouterState({ select: ({ resolvedLocation }) => findTab(resolvedLocation?.pathname ?? "")?.to });
  const search = useTabSearch(to ?? "/");
  const keep = useSession((state) => state.keepTabSearch);
  useEffect(() => {
    if (to) keep(to, search);
  }, [keep, to, search]);
}
