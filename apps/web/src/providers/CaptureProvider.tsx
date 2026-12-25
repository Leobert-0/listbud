import type { PickedImage } from "@listbud/device";
import { type AppError, err, newId } from "@listbud/domain";
import { type CaptureActor, createCaptureMachine, type PhotoSource, prepareReceipt } from "@listbud/receipts";
import { useNavigate } from "@tanstack/react-router";
import { useActorRef, useSelector } from "@xstate/react";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { unwrap } from "@/lib/queries";
import { saveReceipt } from "@/lib/receiptFiles";
import { useReceiptFiles, useRepositories } from "./DataProvider";
import { useDevice, useRestoredPhoto } from "./DeviceProvider";

export type CaptureDraft = PickedImage & { capturedAt: string };
type CaptureContextValue = { actor: CaptureActor; drafts: Map<string, CaptureDraft>; receive: (blob: Blob) => void };

const CaptureContext = createContext<CaptureContextValue | null>(null);

/** Above the screens, because the photo goes from M-12 to M-13, and can come back after Android closed the app. */
export function CaptureProvider({ children }: { children: ReactNode }) {
  const { camera } = useDevice();
  const files = useReceiptFiles();
  const { receipts } = useRepositories();
  const restored = useRestoredPhoto();
  const navigate = useNavigate();

  const [drafts] = useState(() => new Map<string, CaptureDraft>());
  const [keep] = useState(() => (image: PickedImage) => {
    // The receipt gets this ID too, so saving again after a failure cannot add it twice.
    const draftId = newId();
    drafts.set(draftId, { ...image, capturedAt: new Date().toISOString() });
    return { draftId };
  });
  const [machine] = useState(() =>
    createCaptureMachine({
      pick: async (source: PhotoSource) => keep(unwrap(await (source === "camera" ? camera.take() : camera.choose()))),
      save: async (draftId, { rotateDeg, ...link }) => {
        const draft = drafts.get(draftId);
        if (!draft)
          return unwrap(err({ code: "not-found", messageKey: "errors:camera.noPhoto", context: "[web/capture]" }));
        const prepared = unwrap(await prepareReceipt(draft.blob, rotateDeg));
        const details = { id: draftId, capturedAt: draft.capturedAt, ...link };
        return unwrap(await saveReceipt({ files, receipts }, prepared, details));
      },
      release: (draftId) => {
        void drafts.get(draftId)?.discard();
        drafts.delete(draftId);
      },
    }),
  );
  const actor = useActorRef(machine);

  useEffect(() => {
    if (!restored || (!restored.ok && restored.error.code === "cancelled")) return;
    actor.send(restored.ok ? { type: "RECEIVED", ...keep(restored.data) } : { type: "FAILED", error: restored.error });
    void navigate({ to: restored.ok ? "/capture/review" : "/capture" });
  }, [actor, keep, navigate, restored]);

  const receive = (blob: Blob) => actor.send({ type: "RECEIVED", ...keep({ blob, discard: async () => undefined }) });
  return <CaptureContext value={{ actor, drafts, receive }}>{children}</CaptureContext>;
}

type Capture = {
  send: CaptureActor["send"];
  /** A file that was dropped on the window. */
  receive: (blob: Blob) => void;
  state: "choosing" | "picking" | "reviewing" | "saving" | "saved" | "cancelled";
  draft: CaptureDraft | null;
  error: AppError | null;
};

export function useCapture(): Capture {
  const value = useContext(CaptureContext);
  if (!value) throw new Error("useCapture needs a CaptureProvider above it");
  const { actor, drafts, receive } = value;
  const state = useSelector(actor, (snapshot) => snapshot.value);
  const draftId = useSelector(actor, ({ context }) => context.draftId);
  const error = useSelector(actor, ({ context }) => context.error);
  return { send: actor.send, receive, state, error, draft: (draftId && drafts.get(draftId)) || null };
}
