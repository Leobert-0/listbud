import { useSyncExternalStore } from "react";

/** From here on there is a sidebar in place of the tab bar, and a dialog in place of a sheet. See ui-rules.md. */
const WIDE = "(min-width: 1024px)";

function subscribe(listener: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export const useIsWide = (): boolean => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches);
