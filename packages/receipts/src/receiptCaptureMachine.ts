import type { AppError, Receipt } from "@listbud/domain";
import { type ActorRefFrom, assign, fromPromise, setup } from "xstate";
import type { RotateDeg } from "./prepareImage";

export type PhotoSource = "camera" | "gallery";
export type SaveRequest = Pick<Receipt, "linkedTo"> & { rotateDeg: RotateDeg };

/** The image itself is with whoever provides the actors, under the ID of the draft. */
type CaptureContext = {
  draftId: string | null;
  /** Where the photo came from, and where another one comes from. */
  source: PhotoSource;
  error: AppError | null;
  /** The receipt that was just saved. */
  saved: Receipt | null;
};
type CaptureEvent =
  | { type: "START" }
  | { type: "PICK"; source: PhotoSource }
  /** A photo that came by itself: dropped on the window, or given back by Android after a restart. */
  | { type: "RECEIVED"; draftId: string; source: PhotoSource }
  | { type: "FAILED"; error: AppError }
  | { type: "RETAKE" }
  | { type: "SAVE"; request: SaveRequest }
  | { type: "CANCEL" };

const throwUnprovided = async (): Promise<never> => {
  throw new Error("Provide this actor with machine.provide()");
};

const isAppError = (cause: unknown): cause is AppError =>
  typeof cause === "object" && cause !== null && "messageKey" in cause;

/** Closing the camera is not a failure, so nothing is shown for it. */
function errorToShow(cause: unknown): AppError | null {
  if (!isAppError(cause))
    return { code: "unknown", messageKey: "errors:files.failed", cause, context: "[receipts/capture]" };
  return cause.code === "cancelled" ? null : cause;
}

type CaptureWork = {
  /** Both reject with an AppError. */
  pick(source: PhotoSource): Promise<{ draftId: string }>;
  save(draftId: string, request: SaveRequest): Promise<Receipt>;
  /** Deletes the image of a draft that nobody needs any more. */
  release(draftId: string): void;
};

/** M-12 and M-13. The photo stays until it is saved, replaced by another one, or given up on purpose. */
const captureMachine = setup({
  types: { context: {} as CaptureContext, events: {} as CaptureEvent },
  actors: {
    pickImage: fromPromise<{ draftId: string }, { source: PhotoSource }>(throwUnprovided),
    saveReceipt: fromPromise<Receipt, { draftId: string; request: SaveRequest }>(throwUnprovided),
  },
  actions: {
    releaseDraft: (_, _params: { draftId: string | null }) => undefined,
    clearDraft: assign({ draftId: null }),
    clearError: assign({ error: null }),
    showError: assign({ error: (_, params: { cause: unknown }) => errorToShow(params.cause) }),
    keepDraft: assign({ draftId: (_, params: { draftId: string }) => params.draftId }),
  },
  guards: { hasDraft: ({ context }) => context.draftId !== null },
}).createMachine({
  id: "receiptCapture",
  initial: "choosing",
  context: { draftId: null, source: "camera", error: null, saved: null },
  states: {
    choosing: {},
    picking: {
      entry: "clearError",
      invoke: {
        src: "pickImage",
        input: ({ context }) => ({ source: context.source }),
        onDone: {
          target: "reviewing",
          actions: [
            { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
            { type: "keepDraft", params: ({ event }) => event.output },
          ],
        },
        onError: [
          // The photo from before is still good when somebody changes their mind about taking another one.
          {
            guard: "hasDraft",
            target: "reviewing",
            actions: { type: "showError", params: ({ event }) => ({ cause: event.error }) },
          },
          { target: "choosing", actions: { type: "showError", params: ({ event }) => ({ cause: event.error }) } },
        ],
      },
    },
    reviewing: {
      on: { RETAKE: "picking", SAVE: "saving" },
    },
    saving: {
      entry: "clearError",
      // Nothing may take the photo away while it is written.
      on: { START: {}, PICK: {}, RECEIVED: {}, FAILED: {}, CANCEL: {} },
      invoke: {
        src: "saveReceipt",
        input: ({ context, event }) => {
          if (event.type !== "SAVE" || context.draftId === null) throw new Error("There is nothing to save");
          return { draftId: context.draftId, request: event.request };
        },
        onDone: {
          target: "saved",
          actions: [
            { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
            "clearDraft",
            assign({ saved: ({ event }) => event.output }),
          ],
        },
        onError: {
          target: "reviewing",
          actions: { type: "showError", params: ({ event }) => ({ cause: event.error }) },
        },
      },
    },
    saved: {},
    cancelled: {},
  },
  on: {
    START: {
      target: ".choosing",
      actions: [
        { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
        "clearDraft",
        "clearError",
      ],
    },
    // Also while another one is open: a browser does not always say that its file window was closed.
    PICK: { target: ".picking", reenter: true, actions: assign({ source: ({ event }) => event.source }) },
    RECEIVED: {
      target: ".reviewing",
      actions: [
        { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
        { type: "keepDraft", params: ({ event }) => ({ draftId: event.draftId }) },
        assign({ source: ({ event }) => event.source }),
        "clearError",
      ],
    },
    /** The photo did not come back after a restart, or the file is not a photo at all. */
    FAILED: {
      target: ".choosing",
      actions: [
        { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
        "clearDraft",
        { type: "showError", params: ({ event }) => ({ cause: event.error }) },
      ],
    },
    CANCEL: {
      target: ".cancelled",
      actions: [
        { type: "releaseDraft", params: ({ context }) => ({ draftId: context.draftId }) },
        "clearDraft",
        "clearError",
      ],
    },
  },
});

export const createCaptureMachine = ({ pick, save, release }: CaptureWork) =>
  captureMachine.provide({
    actors: {
      pickImage: fromPromise(({ input }) => pick(input.source)),
      saveReceipt: fromPromise(({ input }) => save(input.draftId, input.request)),
    },
    actions: {
      releaseDraft: (_, { draftId }) => {
        if (draftId !== null) release(draftId);
      },
    },
  });
export type CaptureActor = ActorRefFrom<ReturnType<typeof createCaptureMachine>>;
