import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/layout/AppShell";
import { findTab, homeTab } from "@/layout/tabs";

export const Route = createFileRoute("/_tabs")({ component: TabsLayout });

function TabsLayout() {
  const tab = useRouterState({ select: (state) => findTab(state.location.pathname) }) ?? homeTab;
  return (
    <AppShell tab={tab}>
      <Outlet />
    </AppShell>
  );
}
