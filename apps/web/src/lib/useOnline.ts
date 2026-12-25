import { useEffect, useState } from "react";
import { useDevice } from "@/providers/DeviceProvider";

/** Whether the device has a connection. True until the device says otherwise. */
export function useOnline(): boolean {
  const { network } = useDevice();
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let current = true;
    void network.current().then((state) => {
      if (current && state.ok) setOnline(state.data.connected);
    });
    const stop = network.onChange((state) => setOnline(state.connected));
    return () => {
      current = false;
      stop();
    };
  }, [network]);
  return online;
}
