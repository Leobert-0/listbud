import { type BlobStorage, createDevice, type Device, type PickedImage } from "@listbud/device";
import type { Result } from "@listbud/domain";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { DeviceMode } from "@/lib/appEnv";

type DeviceContextValue = {
  device: Device;
  /** A photo that arrived because Android closed the app while the camera was open. */
  restoredPhoto: Result<PickedImage> | null;
};

const DeviceContext = createContext<DeviceContextValue | null>(null);

type Props = {
  mode: DeviceMode;
  /** Tests pass their own mock, to press its buttons. */
  device?: Device;
  /** Where a browser keeps the receipt images. Without it they are gone after a reload. */
  browserStorage?: BlobStorage | undefined;
  children: ReactNode;
};

export function DeviceProvider({ mode, device: given, browserStorage, children }: Props) {
  const [device] = useState(() => given ?? createDevice(mode, browserStorage));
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
