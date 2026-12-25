import { useLayoutEffect } from "react";
import { usePreferences } from "@/stores/preferences";

/** Puts the reading settings on <html>, before anything is drawn. The styles do the rest. */
export function useDisplaySettings(): void {
  const largeText = usePreferences((state) => state.largeText);
  const reduceMotion = usePreferences((state) => state.reduceMotion);
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (largeText) root.dataset.textScale = "large";
    else delete root.dataset.textScale;
    root.dataset.reducedMotion = String(reduceMotion);
  }, [largeText, reduceMotion]);
}
