import { setConsoleLogging } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { appEnv } from "@/lib/appEnv";
import { AskProvider } from "@/providers/AskProvider";
import { DataProvider } from "@/providers/DataProvider";
import { DeviceProvider } from "@/providers/DeviceProvider";
import { I18nProvider } from "@/providers/I18nProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { SyncProvider } from "@/providers/SyncProvider";
import { loadPreferences } from "@/stores/preferences";
import { routeTree } from "./routeTree.gen";
import "./app.css";

setConsoleLogging(import.meta.env.DEV);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

async function start(container: HTMLElement) {
  const { language } = await loadPreferences();
  await initI18n(language);
  createRoot(container).render(
    <StrictMode>
      <I18nProvider>
        <QueryProvider>
          <DeviceProvider mode={appEnv.deviceMode}>
            <DataProvider mode={appEnv.dataMode}>
              <SyncProvider>
                <AskProvider>
                  <RouterProvider router={router} />
                </AskProvider>
              </SyncProvider>
            </DataProvider>
          </DeviceProvider>
        </QueryProvider>
      </I18nProvider>
    </StrictMode>,
  );
}

void start(root);
