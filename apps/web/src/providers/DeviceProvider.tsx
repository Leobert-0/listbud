import { createContext, type ReactNode, useContext } from "react";
import type { DeviceMode } from "@/lib/appEnv";

const DeviceModeContext = createContext<DeviceMode>("mock");

/** Placeholder until item 04 adds the adapters. It only carries the mode. */
export function DeviceProvider({ mode, children }: { mode: DeviceMode; children: ReactNode }) {
  return <DeviceModeContext value={mode}>{children}</DeviceModeContext>;
}

export function useDeviceMode(): DeviceMode {
  return useContext(DeviceModeContext);
}
