import { useRouterState } from "@tanstack/react-router";
import type { Tab } from "@/layout/tabs";
import { type TabSearch, useSession } from "@/stores/session";

const none: TabSearch = {};

/** The filters of a tab: from the address, or the last ones while a record is open beside the list. */
export function useTabSearch(to: Tab["to"]): TabSearch {
  const here = useRouterState({
    select: ({ matches }): TabSearch | undefined => {
      const last = matches.at(-1);
      return last?.routeId === (to === "/" ? "/_tabs/" : `/_tabs${to}/`) ? (last.search as TabSearch) : undefined;
    },
  });
  const kept = useSession((state) => state.tabSearch[to]);
  return here ?? kept ?? none;
}
