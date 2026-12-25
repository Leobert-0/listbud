import { createMockCamera, nativeCamera, webCamera } from "./camera/adapters";
import type { CameraAdapter } from "./camera/types";
import { type DocumentAdapter, fileInput } from "./documents/adapters";
import { createBlobFileStore, createMemoryBlobStorage } from "./files/blobFileStore";
import { nativeFileStore } from "./files/nativeFileStore";
import type { BlobStorage, FileStore } from "./files/types";
import { createMockNetwork, deviceNetwork, type NetworkAdapter } from "./network/adapters";
import { nativeNotifications } from "./notifications/nativeNotifications";
import { createMockNotifications, webNotifications } from "./notifications/otherNotifications";
import type { NotificationAdapter } from "./notifications/types";
import { detectRuntime, type Runtime } from "./runtime";
import { createMockShare, nativeShare, type ShareAdapter, webShare } from "./share/adapters";
import { createMockSystem, nativeSystem, type SystemAdapter, webSystem } from "./system/adapters";

export type Device = {
  kind: Runtime | "mock";
  camera: CameraAdapter;
  documents: DocumentAdapter;
  files: FileStore;
  notifications: NotificationAdapter;
  network: NetworkAdapter;
  share: ShareAdapter;
  system: SystemAdapter;
};

/** "auto" and "real" both follow the runtime, because every capability has a native and a browser adapter. */
export function createDevice(
  mode: "auto" | "mock" | "real",
  browserStorage: BlobStorage = createMemoryBlobStorage(),
): Device {
  if (mode === "mock") {
    return {
      kind: "mock",
      camera: createMockCamera(),
      documents: fileInput,
      files: createBlobFileStore(browserStorage),
      notifications: createMockNotifications(),
      network: createMockNetwork(),
      share: createMockShare(),
      system: createMockSystem(),
    };
  }
  const native = detectRuntime() === "native";
  return {
    kind: native ? "native" : "web",
    camera: native ? nativeCamera : webCamera,
    documents: fileInput,
    files: native ? nativeFileStore : createBlobFileStore(browserStorage),
    notifications: native ? nativeNotifications : webNotifications,
    network: deviceNetwork,
    share: native ? nativeShare : webShare,
    system: native ? nativeSystem : webSystem,
  };
}
