import { createRootRouteWithContext } from "@tanstack/react-router";
import { RootLayout } from "@/layout/RootLayout";
import type { RouterContext } from "@/lib/requireEditor";

export const Route = createRootRouteWithContext<RouterContext>()({ component: RootLayout });
