import { type RefObject, useEffect } from "react";
import { useDevice } from "@/providers/DeviceProvider";

/** A slow phone needs about a second to open its keyboard. */
const KEYBOARD_OPENS_MS = 2000;

/**
 * When the keyboard is slow, Android scrolls the field that has the focus under the title bar, even when it was
 * visible. This brings it back. CSS scroll-padding does not help, because Android does that scroll, not the page.
 */
export function useFieldAboveKeyboard(titleBar: RefObject<HTMLElement | null>): void {
  const { system } = useDevice();
  useEffect(() => {
    let opening: AbortController | undefined;
    const bringBack = () => {
      const field = document.activeElement;
      const barBottom = titleBar.current?.getBoundingClientRect().bottom ?? 0;
      if (!field?.matches("input, textarea") || field.getBoundingClientRect().top >= barBottom) return;
      field.scrollIntoView({ block: "center" });
    };
    const forget = system.onKeyboard((open) => {
      opening?.abort();
      if (!open) return;
      const current = new AbortController();
      const { signal } = current;
      opening = current;
      const timer = setTimeout(() => current.abort(), KEYBOARD_OPENS_MS);
      signal.addEventListener("abort", () => clearTimeout(timer));
      window.addEventListener("scroll", bringBack, { signal });
      // From the first touch on, the person decides what is visible.
      window.addEventListener("pointerdown", () => current.abort(), { signal });
    });
    return () => {
      forget();
      opening?.abort();
    };
  }, [system, titleBar]);
}
