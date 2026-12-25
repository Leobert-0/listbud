import type { PluginListenerHandle } from "@capacitor/core";

export type Unsubscribe = () => void;

/** Capacitor hands over a listener's handle later. This lets the caller stop listening at once, without waiting for it. */
export function toUnsubscribe(handle: Promise<PluginListenerHandle>): Unsubscribe {
  return () => void handle.then((listener) => listener.remove());
}
