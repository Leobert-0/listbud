import { createBlobStorage, openDb } from "@listbud/data";
import { setConsoleLogging } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { DomainHelpersProvider } from "@listbud/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { appEnv } from "@/lib/appEnv";
import { domainHelpers } from "@/lib/domainHelpers";
import { AskProvider } from "@/providers/AskProvider";
import { DataProvider } from "@/providers/DataProvider";
import { DeviceProvider } from "@/providers/DeviceProvider";
import { I18nProvider } from "@/providers/I18nProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { SyncProvider } from "@/providers/SyncProvider";
import { loadDrafts } from "@/stores/drafts";
import { loadPreferences } from "@/stores/preferences";
import { AppRouter } from "./AppRouter";
import "./app.css";

setConsoleLogging(import.meta.env.DEV);

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

/** Opened at its first use. */
const db = appEnv.dataMode === "local" ? openDb() : undefined;

async function start(container: HTMLElement) {
  const [{ language }] = await Promise.all([loadPreferences(), loadDrafts()]);
  await initI18n(language);
  createRoot(container).render(
    <StrictMode>
      <I18nProvider>
        <DomainHelpersProvider helpers={domainHelpers}>
          <QueryProvider>
            <DeviceProvider mode={appEnv.deviceMode} browserStorage={db && createBlobStorage(db)}>
              <DataProvider db={db}>
                <SyncProvider db={db}>
                  <AskProvider>
                    <AppRouter />
                  </AskProvider>
                </SyncProvider>
              </DataProvider>
            </DeviceProvider>
          </QueryProvider>
        </DomainHelpersProvider>
      </I18nProvider>
    </StrictMode>,
  );
}

void start(root);
