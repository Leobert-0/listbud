import { createRootRouteWithContext } from "@tanstack/react-router";
import { RootLayout } from "@/layout/RootLayout";
import { categoriesQuery } from "@/lib/queries";
import type { RouterContext } from "@/lib/requireEditor";
import { requireStarted } from "@/lib/requireStarted";

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: requireStarted,
  // The names of categories are on almost every screen. If they came after the records, all of them
  // would be called "Other" for a moment. A failure is not thrown here: the screens show their own.
  loader: ({ context }) => context.queryClient.prefetchQuery(categoriesQuery(context.repositories)),
  component: RootLayout,
});
