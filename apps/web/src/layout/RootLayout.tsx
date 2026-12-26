import { Toaster } from "@listbud/ui";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { appEnv } from "@/lib/appEnv";
import { useConflictNotice } from "@/lib/syncQueries";
import { useAndroidBack } from "@/lib/useAndroidBack";
import { useBillCycle } from "@/lib/useBillCycle";
import { useDisplaySettings } from "@/lib/useDisplaySettings";
import { useIsWide } from "@/lib/useIsWide";
import { useKeepTabSearch } from "@/lib/useKeepTabSearch";
import { useReceiptCleanUp } from "@/lib/useReceiptCleanUp";
import { useReminderSchedule } from "@/lib/useReminderSchedule";
import { useReminderTaps } from "@/lib/useReminderTaps";
import { CaptureProvider } from "@/providers/CaptureProvider";
import { AskSheet } from "@/screens/ask/AskSheet";
import { ReminderRequest } from "./ReminderRequest";
import { RemovedDialog } from "./RemovedDialog";
import { SidebarShell } from "./SidebarShell";
import { findTab } from "./tabs";

/** What every screen shares. */
export function RootLayout() {
  const { t } = useTranslation("common");
  const onTab = useRouterState({ select: (state) => findTab(state.location.pathname) !== undefined });
  const isWide = useIsWide();
  useAndroidBack();
  useDisplaySettings();
  useBillCycle();
  useConflictNotice();
  useKeepTabSearch();
  useReceiptCleanUp();
  useReminderSchedule();
  useReminderTaps();
  return (
    <>
      <CaptureProvider>
        <SidebarShell>
          <Outlet />
        </SidebarShell>
      </CaptureProvider>
      <AskSheet />
      {appEnv.publicDemo ? null : <ReminderRequest />}
      <RemovedDialog />
      {/* Above the Add button on a tab, and above the action band of a form. The wide layout has neither there. */}
      <Toaster label={t("notifications")} bottom={`calc(var(--safe-bottom) + ${isWide ? 24 : onTab ? 144 : 96}px)`} />
    </>
  );
}
