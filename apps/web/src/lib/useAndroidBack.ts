import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useDevice } from "@/providers/DeviceProvider";

/** Radix and vaul mark everything that floats with a role and a state. */
const OPEN_LAYER = ["dialog", "alertdialog", "menu", "listbox"]
  .map((role) => `[role="${role}"][data-state="open"]`)
  .join(", ");

/** Where the app starts. What was open before is not a way back. */
const ROOTS = ["/", "/welcome"];

/** Closes what floats, then goes back one screen, or Home when nothing is behind. From Home it leaves the app. */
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
        } else if (ROOTS.includes(router.state.location.pathname)) system.leaveApp();
        else if (router.history.canGoBack()) router.history.back();
        else void navigate({ to: "/", replace: true });
      }),
    [system, router, navigate],
  );
}
