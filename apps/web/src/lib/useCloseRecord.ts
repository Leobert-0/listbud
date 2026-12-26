import { useRouter, useRouterState } from "@tanstack/react-router";
import { findTab } from "@/layout/tabs";
import { useSession } from "@/stores/session";
import { useOpenRecord } from "./useOpenRecord";

/** Closes the side panel. The list beside it stays as it is, with its filter. */
export function useCloseRecord(): () => void {
  const router = useRouter();
  const tab = useRouterState({ select: ({ location }) => findTab(`/${location.pathname.split("/")[1]}`) });
  const tabSearch = useSession((state) => state.tabSearch);
  const { month } = useOpenRecord("categoryId");
  return () => {
    const to = tab?.to ?? "/";
    // The month may have changed in the panel, and the list went with it.
    if (to === "/reports") return void router.navigate({ to, search: { month }, replace: true });
    void router.navigate({ to, search: tabSearch[to] ?? {}, replace: true });
  };
}
