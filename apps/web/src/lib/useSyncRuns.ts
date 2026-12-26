import type { SyncRunner } from "@listbud/sync";
import { useEffect } from "react";
import { useDevice } from "@/providers/DeviceProvider";
import { useSession } from "@/stores/session";

/** Syncs while somebody is signed in: at once, when the app comes back to the front, and when the connection does. */
export function useSyncRuns(sync: SyncRunner): void {
  const { network } = useDevice();
  const isSignedIn = useSession(({ account }) => account !== null);
  useEffect(() => {
    if (!isSignedIn) return;
    const comeBack = () => {
      if (document.visibilityState === "visible") void sync.now();
    };
    sync.start();
    document.addEventListener("visibilitychange", comeBack);
    const stopNetwork = network.onChange(({ connected }) => {
      if (connected) void sync.now();
    });
    return () => {
      document.removeEventListener("visibilitychange", comeBack);
      stopNetwork();
      sync.stop();
    };
  }, [isSignedIn, network, sync]);
}
