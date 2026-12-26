import { act } from "@testing-library/react";

const listeners = new Set<() => void>();
let width = 390;

/** jsdom has no layout. This only answers the question that `useIsWide()` asks. */
export function setWidth(next: number): void {
  act(() => {
    width = next;
    for (const listener of listeners) listener();
  });
}

export function installWidth(): void {
  window.matchMedia = (media) => {
    const from = /min-width: (\d+)px/.exec(media)?.[1];
    return {
      media,
      get matches() {
        return from ? width >= Number(from) : media.includes("prefers-reduced-motion");
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    } as unknown as MediaQueryList;
  };
}
