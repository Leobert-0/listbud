import { createDevice, createMockNetwork, createMockSystem } from "@listbud/device";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { act } from "@testing-library/react";
import { AppRouter } from "@/AppRouter";
import { DataProvider } from "@/providers/DataProvider";
import { DeviceProvider } from "@/providers/DeviceProvider";
import { createQueryClient } from "@/providers/QueryProvider";
import { renderWithApp } from "./renderWithApp";

/** The whole app with sample data, at the last of these paths. */
export const openApp = (...entries: string[]) => openAppWith(createMemoryHistory({ initialEntries: entries }));

export function openAppWith(history: RouterHistory) {
  const system = createMockSystem();
  const network = createMockNetwork();
  const app = renderWithApp(
    <QueryClientProvider client={createQueryClient()}>
      <DeviceProvider mode="mock" device={{ ...createDevice("mock"), system, network }}>
        <DataProvider mode="sample">
          <AppRouter history={history} />
        </DataProvider>
      </DeviceProvider>
    </QueryClientProvider>,
  );
  const pressBack = () => act(async () => system.pressBack());
  return { ...app, system, network, pressBack, path: () => history.location.pathname };
}
