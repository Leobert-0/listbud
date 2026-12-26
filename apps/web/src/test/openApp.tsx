import type { ListBudDb } from "@listbud/data";
import {
  type CameraAdapter,
  createDevice,
  createMockNetwork,
  createMockNotifications,
  createMockShare,
  createMockSystem,
  type DocumentAdapter,
  type MockNotifications,
} from "@listbud/device";
import type { Cloud } from "@listbud/sync";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { act } from "@testing-library/react";
import { vi } from "vitest";
import { AppRouter } from "@/AppRouter";
import { AskProvider } from "@/providers/AskProvider";
import { DataProvider } from "@/providers/DataProvider";
import { DeviceProvider } from "@/providers/DeviceProvider";
import { createQueryClient } from "@/providers/QueryProvider";
import { SyncProvider } from "@/providers/SyncProvider";
import { renderWithApp } from "./renderWithApp";

/** The whole app with sample data, at the last of these paths. */
export const openApp = (...entries: string[]) => openAppWith(createMemoryHistory({ initialEntries: entries }));

/** The same with the records of a real database. */
export const openLocalApp = (db: ListBudDb, ...entries: string[]) =>
  openAppWith(createMemoryHistory({ initialEntries: entries }), { db });

type Extras = {
  db?: ListBudDb;
  cloud?: Cloud;
  onCamera?: Pick<CameraAdapter, "onRestored">;
  notifications?: MockNotifications;
};

export function openAppWith(
  history: RouterHistory,
  { db, cloud, onCamera, notifications = createMockNotifications() }: Extras = {},
) {
  const system = createMockSystem();
  const network = createMockNetwork();
  const share = createMockShare();
  const device = createDevice("mock");
  const camera = {
    ...device.camera,
    take: vi.fn<CameraAdapter["take"]>(device.camera.take),
    choose: vi.fn<CameraAdapter["choose"]>(device.camera.choose),
    ...onCamera,
  };
  /** Nobody chooses a file, until a test says which one. */
  const documents = { open: vi.fn<DocumentAdapter["open"]>(async () => null) };
  const queryClient = createQueryClient();
  const app = renderWithApp(
    <QueryClientProvider client={queryClient}>
      <DeviceProvider mode="mock" device={{ ...device, camera, documents, system, network, share, notifications }}>
        <DataProvider db={db}>
          <SyncProvider db={db} cloud={cloud}>
            <AskProvider>
              <AppRouter history={history} />
            </AskProvider>
          </SyncProvider>
        </DataProvider>
      </DeviceProvider>
    </QueryClientProvider>,
  );
  const pressBack = () => act(async () => system.pressBack());
  return {
    ...app,
    queryClient,
    camera,
    documents,
    system,
    network,
    share,
    notifications,
    pressBack,
    path: () => history.location.pathname,
  };
}
