import { useQueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { useState } from "react";
import type { RouterContext } from "@/lib/requireEditor";
import { useIsSample, useRepositories } from "@/providers/DataProvider";
import { ErrorScreen } from "./layout/ErrorScreen";
import { findTab } from "./layout/tabs";
import { routeTree } from "./routeTree.gen";

const createAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    ...(history && { history }),
    // AppRouter fills this in below, before the first route loads.
    context: undefined as unknown as RouterContext,
    scrollRestoration: true,
    defaultErrorComponent: ErrorScreen,
    // In the wide layout one record follows another in the side panel. Each starts fresh, without an open sheet.
    defaultRemountDeps: ({ params }) => params,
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
  const isSample = useIsSample();
  const [router] = useState(() => createAppRouter(history));
  return <RouterProvider router={router} context={{ queryClient, repositories, isSample }} />;
}
