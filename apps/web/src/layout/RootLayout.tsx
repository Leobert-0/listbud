import { Toaster } from "@listbud/ui";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAndroidBack } from "@/lib/useAndroidBack";
import { useBillCycle } from "@/lib/useBillCycle";
import { useDisplaySettings } from "@/lib/useDisplaySettings";
import { useReceiptCleanUp } from "@/lib/useReceiptCleanUp";
import { CaptureProvider } from "@/providers/CaptureProvider";
import { findTab } from "./tabs";

/** What every screen shares. */
export function RootLayout() {
  const { t } = useTranslation("common");
  const onTab = useRouterState({ select: (state) => findTab(state.location.pathname) !== undefined });
  useAndroidBack();
  useDisplaySettings();
  useBillCycle();
  useReceiptCleanUp();
  return (
    <>
      <CaptureProvider>
        <Outlet />
      </CaptureProvider>
      {/* Above the Add button on a tab, and above the action band of a form. */}
      <Toaster label={t("notifications")} bottom={`calc(var(--safe-bottom) + ${onTab ? 144 : 96}px)`} />
    </>
  );
}
