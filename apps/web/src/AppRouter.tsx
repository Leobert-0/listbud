import { useQueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { useState } from "react";
import type { RouterContext } from "@/lib/requireEditor";
import { useRepositories } from "@/providers/DataProvider";
import { findTab } from "./layout/tabs";
import { routeTree } from "./routeTree.gen";

const createAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    ...(history && { history }),
    // AppRouter fills this in below, before the first route loads.
    context: undefined as unknown as RouterContext,
    scrollRestoration: true,
    // A tab keeps one position however it is reached. Other screens have one for each visit.
    getScrollRestorationKey: ({ pathname, state }) => (findTab(pathname) ? pathname : (state.__TSR_key ?? pathname)),
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}

/** Tests pass a history in memory. */
export function AppRouter({ history }: { history?: RouterHistory }) {
  const queryClient = useQueryClient();
  const repositories = useRepositories();
  const [router] = useState(() => createAppRouter(history));
  return <RouterProvider router={router} context={{ queryClient, repositories }} />;
}
