import type { PickedImage } from "@listbud/device";
import { type AppError, err, newId, type Receipt, receiptKindOf } from "@listbud/domain";
import {
  type CaptureActor,
  createCaptureMachine,
  type PhotoSource,
  prepareReceipt,
  type SaveRequest,
} from "@listbud/receipts";
import { useNavigate } from "@tanstack/react-router";
import { useActorRef, useSelector } from "@xstate/react";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { waitFor } from "xstate";
import { unwrap } from "@/lib/queries";
import { saveReceipt } from "@/lib/receiptFiles";
import { useReceiptsChanged } from "@/lib/receiptQueries";
import { useReceiptFiles, useRepositories } from "./DataProvider";
import { useDevice, useRestoredPhoto } from "./DeviceProvider";

/** A photo that is not saved yet. */
export type CaptureDraft = PickedImage & { id: string; capturedAt: string };
type CaptureContextValue = {
  actor: CaptureActor;
  drafts: Map<string, CaptureDraft>;
  receive: (blob: Blob) => void;
  save: (request: SaveRequest) => Promise<Receipt | null>;
};

const CaptureContext = createContext<CaptureContextValue | null>(null);

/** Above the screens, because the photo goes from M-12 to M-13, and can come back after Android closed the app. */
export function CaptureProvider({ children }: { children: ReactNode }) {
  const { camera } = useDevice();
  const files = useReceiptFiles();
  const { receipts } = useRepositories();
  const restored = useRestoredPhoto();
  const navigate = useNavigate();
  const receiptsChanged = useReceiptsChanged();

  const [drafts] = useState(() => new Map<string, CaptureDraft>());
  const [keep] = useState(() => (image: PickedImage) => {
    // The receipt gets this ID too, so saving again after a failure cannot add it twice.
    const draftId = newId();
    drafts.set(draftId, { ...image, id: draftId, capturedAt: new Date().toISOString() });
    return { draftId };
  });
  const [machine] = useState(() =>
    createCaptureMachine({
      pick: async (source: PhotoSource) => keep(unwrap(await (source === "camera" ? camera.take() : camera.choose()))),
      save: async (draftId, { rotateDeg, linkedTo }) => {
        const draft = drafts.get(draftId);
        if (!draft)
          return unwrap(err({ code: "not-found", messageKey: "errors:camera.noPhoto", context: "[web/capture]" }));
        const prepared = unwrap(await prepareReceipt(draft.blob, rotateDeg));
        const details = { id: draftId, capturedAt: draft.capturedAt, linkedTo, kind: receiptKindOf(linkedTo) };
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
    actor.send(
      restored.ok
        ? { type: "RECEIVED", ...keep(restored.data), source: "camera" }
        : { type: "FAILED", error: restored.error },
    );
    void navigate({ to: restored.ok ? "/capture/review" : "/capture" });
  }, [actor, keep, navigate, restored]);

  const receive = (blob: Blob) =>
    actor.send({ type: "RECEIVED", ...keep({ blob, discard: async () => undefined }), source: "gallery" });
  const save = async (request: SaveRequest) => {
    actor.send({ type: "SAVE", request });
    const { value: state, context } = await waitFor(actor, (snapshot) => snapshot.value !== "saving");
    if (state !== "saved") return null;
    await receiptsChanged();
    return context.saved;
  };
  return <CaptureContext value={{ actor, drafts, receive, save }}>{children}</CaptureContext>;
}

type Capture = {
  send: CaptureActor["send"];
  /** A file that was dropped on the window. */
  receive: (blob: Blob) => void;
  /** Null when it failed. The photo is still there then, and `error` says why. */
  save: CaptureContextValue["save"];
  source: PhotoSource;
  state: "choosing" | "picking" | "reviewing" | "saving" | "saved" | "cancelled";
  draft: CaptureDraft | null;
  error: AppError | null;
};

export function useCapture(): Capture {
  const value = useContext(CaptureContext);
  if (!value) throw new Error("useCapture needs a CaptureProvider above it");
  const { actor, drafts, receive, save } = value;
  const state = useSelector(actor, (snapshot) => snapshot.value);
  const draftId = useSelector(actor, ({ context }) => context.draftId);
  const error = useSelector(actor, ({ context }) => context.error);
  const source = useSelector(actor, ({ context }) => context.source);
  return { send: actor.send, receive, save, state, source, error, draft: (draftId && drafts.get(draftId)) || null };
}
