import { useEffect, useState } from "react";
import { useDevice } from "@/providers/DeviceProvider";

/** True while the on-screen keyboard is up. */
export function useKeyboardOpen(): boolean {
  const { system } = useDevice();
  const [open, setOpen] = useState(false);
  useEffect(() => system.onKeyboard(setOpen), [system]);
  return open;
}
