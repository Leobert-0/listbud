import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { useDrafts } from "@/stores/drafts";

// jsdom has no matchMedia. Reduced motion makes every change instant, so tests do not wait for one.
window.matchMedia = (media) =>
  ({
    media,
    matches: media.includes("prefers-reduced-motion"),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }) as unknown as MediaQueryList;

// Radix measures a switch with it. Nothing has a size in jsdom, so nothing is reported.
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(() => {
  cleanup();
  useDrafts.setState({ drafts: {} });
});
