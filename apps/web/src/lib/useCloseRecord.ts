import { useRouter, useRouterState } from "@tanstack/react-router";
import { findTab } from "@/layout/tabs";
import { useSession } from "@/stores/session";

/** Closes the side panel. The list beside it stays as it is, with its filter. */
export function useCloseRecord(): () => void {
  const router = useRouter();
  const tab = useRouterState({ select: ({ location }) => findTab(`/${location.pathname.split("/")[1]}`) });
  const tabSearch = useSession((state) => state.tabSearch);
  return () => {
    const to = tab?.to ?? "/";
    void router.navigate({ to, search: tabSearch[to] ?? {}, replace: true });
  };
}
