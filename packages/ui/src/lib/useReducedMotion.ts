import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the phone or the app's own setting asks for less motion. The CSS in base.css reads the same two. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readReducedMotion, () => false);
}

function readReducedMotion(): boolean {
  return document.documentElement.dataset.reducedMotion === "true" || window.matchMedia(QUERY).matches;
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  const observer = new MutationObserver(onChange);
  media.addEventListener("change", onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-reduced-motion"] });
  return () => {
    media.removeEventListener("change", onChange);
    observer.disconnect();
  };
}
