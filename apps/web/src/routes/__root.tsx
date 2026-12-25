import { createRootRouteWithContext } from "@tanstack/react-router";
import { RootLayout } from "@/layout/RootLayout";
import type { RouterContext } from "@/lib/requireEditor";
import { requireStarted } from "@/lib/requireStarted";

export const Route = createRootRouteWithContext<RouterContext>()({ beforeLoad: requireStarted, component: RootLayout });
