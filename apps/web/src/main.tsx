import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { readAppEnv } from "@/lib/appEnv";
import { AskProvider } from "@/providers/AskProvider";
import { DataProvider } from "@/providers/DataProvider";
import { DeviceProvider } from "@/providers/DeviceProvider";
import { I18nProvider } from "@/providers/I18nProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { SyncProvider } from "@/providers/SyncProvider";
import { routeTree } from "./routeTree.gen";
import "./app.css";

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const { dataMode, deviceMode } = readAppEnv(import.meta.env);
const container = document.getElementById("root");
if (!container) throw new Error("index.html has no #root element");

createRoot(container).render(
  <StrictMode>
    <I18nProvider>
      <QueryProvider>
        <DeviceProvider mode={deviceMode}>
          <DataProvider mode={dataMode}>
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
