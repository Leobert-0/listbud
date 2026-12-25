import { useNavigate } from "@tanstack/react-router";
import { usePreferences } from "@/stores/preferences";

/** Remembers that this device has a household, and opens Home. */
export function useFinishSetup(): () => void {
  const navigate = useNavigate();
  const setStarted = usePreferences((state) => state.setStarted);
  return () => {
    setStarted();
    void navigate({ to: "/", replace: true });
  };
}
