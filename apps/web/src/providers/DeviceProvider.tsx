import { createDevice, type Device, type PickedImage } from "@homeledger/device";
import type { Result } from "@homeledger/domain";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { DeviceMode } from "@/lib/appEnv";

type DeviceContextValue = {
  device: Device;
  /** A photo that arrived because Android closed the app while the camera was open. */
  restoredPhoto: Result<PickedImage> | null;
};

const DeviceContext = createContext<DeviceContextValue | null>(null);

export function DeviceProvider({ mode, children }: { mode: DeviceMode; children: ReactNode }) {
  const [device] = useState(() => createDevice(mode));
  const [restoredPhoto, setRestoredPhoto] = useState<Result<PickedImage> | null>(null);

  useEffect(() => device.camera.onRestored(setRestoredPhoto), [device]);

  return <DeviceContext value={{ device, restoredPhoto }}>{children}</DeviceContext>;
}

function useDeviceContext(): DeviceContextValue {
  const value = useContext(DeviceContext);
  if (!value) throw new Error("useDevice needs a DeviceProvider above it");
  return value;
}

export function useDevice(): Device {
  return useDeviceContext().device;
}

export function useRestoredPhoto(): Result<PickedImage> | null {
  return useDeviceContext().restoredPhoto;
}
