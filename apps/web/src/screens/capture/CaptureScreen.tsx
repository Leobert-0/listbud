import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useGoBack } from "@/lib/useGoBack";
import { useCapture } from "@/providers/CaptureProvider";
import { CaptureSheet } from "./CaptureSheet";

/** M-12 */
export function CaptureScreen() {
  const goBack = useGoBack();
  const navigate = useNavigate();
  const { send, state } = useCapture();

  useEffect(() => {
    if (state === "reviewing") void navigate({ to: "/capture/review", replace: true });
    // What is left of the receipt before this one.
    else if (state === "saved" || state === "cancelled") send({ type: "START" });
  }, [state, send, navigate]);

  return (
    <main className="min-h-dvh bg-canvas">
      <CaptureSheet
        open
        onOpenChange={(open) => {
          if (open) return;
          send({ type: "CANCEL" });
          goBack();
        }}
      />
    </main>
  );
}
