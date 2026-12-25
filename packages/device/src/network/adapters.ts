import { Network } from "@capacitor/network";
import { err, logError, ok, type Result } from "@listbud/domain";
import { toUnsubscribe, type Unsubscribe } from "../subscription";

/** Whether the device has a connection. It does not say that the server can be reached. */
export type NetworkState = { connected: boolean; connection: "wifi" | "cellular" | "none" | "unknown" };

export type NetworkAdapter = {
  current(): Promise<Result<NetworkState>>;
  onChange(listener: (state: NetworkState) => void): Unsubscribe;
};

/** The plugin covers both Android and the browser. */
export const deviceNetwork: NetworkAdapter = {
  async current() {
    try {
      const { connected, connectionType } = await Network.getStatus();
      return ok({ connected, connection: connectionType });
    } catch (cause) {
      logError("[device/network.current]", cause);
      return err({
        code: "device-unavailable",
        messageKey: "errors:network.unknown",
        cause,
        context: "[device/network.current]",
      });
    }
  },
  onChange(listener) {
    return toUnsubscribe(
      Network.addListener("networkStatusChange", ({ connected, connectionType }) =>
        listener({ connected, connection: connectionType }),
      ),
    );
  },
};

export type MockNetwork = NetworkAdapter & { set(state: NetworkState): void };

export function createMockNetwork(initial: NetworkState = { connected: true, connection: "wifi" }): MockNetwork {
  let state = initial;
  const listeners = new Set<(state: NetworkState) => void>();
  return {
    current: async () => ok(state),
    onChange(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    set(next) {
      state = next;
      for (const listener of listeners) listener(next);
    },
  };
}
