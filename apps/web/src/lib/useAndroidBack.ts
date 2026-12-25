import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useDevice } from "@/providers/DeviceProvider";

/** Radix and vaul mark everything that floats with a role and a state. */
const OPEN_LAYER = ["dialog", "alertdialog", "menu", "listbox"]
  .map((role) => `[role="${role}"][data-state="open"]`)
  .join(", ");

/** Closes what floats, then goes back one screen, then goes Home, then leaves the app. */
export function useAndroidBack(): void {
  const { system } = useDevice();
  const router = useRouter();
  const navigate = useNavigate();

  useEffect(
    () =>
      system.onBack(() => {
        // Escape already closes the top layer, and it lets a layer refuse.
        if (document.querySelector(OPEN_LAYER)) {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        } else if (router.history.canGoBack()) router.history.back();
        else if (router.state.location.pathname !== "/") void navigate({ to: "/", replace: true });
        else system.leaveApp();
      }),
    [system, router, navigate],
  );
}
