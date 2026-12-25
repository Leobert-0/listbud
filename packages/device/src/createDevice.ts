import { createMockCamera, nativeCamera, webCamera } from "./camera/adapters";
import type { CameraAdapter } from "./camera/types";
import { createBlobFileStore, createMemoryBlobStorage } from "./files/blobFileStore";
import { nativeFileStore } from "./files/nativeFileStore";
import type { BlobStorage, FileStore } from "./files/types";
import { createMockNetwork, deviceNetwork, type NetworkAdapter } from "./network/adapters";
import { nativeNotifications } from "./notifications/nativeNotifications";
import { createMockNotifications, webNotifications } from "./notifications/otherNotifications";
import type { NotificationAdapter } from "./notifications/types";
import { detectRuntime, type Runtime } from "./runtime";

export type Device = {
  kind: Runtime | "mock";
  camera: CameraAdapter;
  files: FileStore;
  notifications: NotificationAdapter;
  network: NetworkAdapter;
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
      files: createBlobFileStore(createMemoryBlobStorage()),
      notifications: createMockNotifications(),
      network: createMockNetwork(),
    };
  }
  const native = detectRuntime() === "native";
  return {
    kind: native ? "native" : "web",
    camera: native ? nativeCamera : webCamera,
    files: native ? nativeFileStore : createBlobFileStore(browserStorage),
    notifications: native ? nativeNotifications : webNotifications,
    network: deviceNetwork,
  };
}
