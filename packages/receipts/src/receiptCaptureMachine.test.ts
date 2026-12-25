import type { AppError, Receipt } from "@listbud/domain";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createActor, waitFor } from "xstate";
import { createCaptureMachine, type PhotoSource, type SaveRequest } from "./receiptCaptureMachine";

const failure = (code: AppError["code"]): AppError => ({ code, messageKey: "errors:files.failed", context: "test" });
const request: SaveRequest = { linkedTo: null, rotateDeg: 90 };

const pick = vi.fn<(source: PhotoSource) => Promise<{ draftId: string }>>();
const save = vi.fn<(draftId: string, request: SaveRequest) => Promise<Receipt>>();
const release = vi.fn<(draftId: string) => void>();

function start() {
  const machine = createCaptureMachine({ pick, save, release });
  const actor = createActor(machine).start();
  const reach = (state: "choosing" | "reviewing" | "saved") => waitFor(actor, (snapshot) => snapshot.matches(state));
  return { actor, reach };
}

beforeEach(() => {
  vi.resetAllMocks();
  pick.mockResolvedValue({ draftId: "first" });
  save.mockResolvedValue({ id: "first" } as Receipt);
});

describe("the capture machine", () => {
  it("takes a photo, saves it and lets go of the draft", async () => {
    const { actor, reach } = start();
    actor.send({ type: "PICK", source: "camera" });
    await reach("reviewing");
    actor.send({ type: "SAVE", request });
    const { context } = await reach("saved");
    expect(pick).toHaveBeenCalledExactlyOnceWith("camera");
    expect(save).toHaveBeenCalledExactlyOnceWith("first", request);
    expect(context).toMatchObject({ draftId: null, error: null, saved: { id: "first" } });
    expect(release).toHaveBeenLastCalledWith("first");
  });

  it("goes back to the choice, without an error when the camera was only closed", async () => {
    const { actor, reach } = start();
    pick.mockRejectedValueOnce(failure("cancelled"));
    actor.send({ type: "PICK", source: "camera" });
    expect((await reach("choosing")).context.error).toBeNull();
    pick.mockRejectedValueOnce(failure("permission-denied"));
    actor.send({ type: "PICK", source: "camera" });
    expect((await reach("choosing")).context.error?.code).toBe("permission-denied");
  });

  it("keeps the photo when saving fails, and saves the same one again", async () => {
    const { actor, reach } = start();
    actor.send({ type: "PICK", source: "gallery" });
    await reach("reviewing");
    save.mockRejectedValueOnce(failure("storage-full"));
    actor.send({ type: "SAVE", request });
    const { context } = await reach("reviewing");
    expect(context).toMatchObject({ draftId: "first", error: { code: "storage-full" } });
    expect(release).not.toHaveBeenCalledWith("first");
    actor.send({ type: "SAVE", request });
    await reach("saved");
    expect(save).toHaveBeenLastCalledWith("first", request);
  });

  it("keeps the first photo until another one is really there", async () => {
    const { actor, reach } = start();
    actor.send({ type: "PICK", source: "gallery" });
    await reach("reviewing");
    pick.mockRejectedValueOnce(failure("cancelled"));
    actor.send({ type: "RETAKE" });
    expect((await reach("reviewing")).context.draftId).toBe("first");
    expect(release).not.toHaveBeenCalledWith("first");
    pick.mockResolvedValueOnce({ draftId: "second" });
    actor.send({ type: "RETAKE" });
    expect((await reach("reviewing")).context.draftId).toBe("second");
    expect(release).toHaveBeenLastCalledWith("first");
    expect(pick.mock.calls).toEqual([["gallery"], ["gallery"], ["gallery"]]);
  });

  it("does not hang when a browser never says that its window was closed", async () => {
    const { actor, reach } = start();
    pick.mockReturnValueOnce(new Promise(() => undefined));
    actor.send({ type: "PICK", source: "gallery" });
    actor.send({ type: "PICK", source: "camera" });
    expect((await reach("reviewing")).context.draftId).toBe("first");
  });

  it("shows a photo that Android gives back after a restart", () => {
    const { actor } = start();
    actor.send({ type: "RECEIVED", draftId: "restored", source: "gallery" });
    expect(actor.getSnapshot()).toMatchObject({ value: "reviewing", context: { draftId: "restored" } });
  });

  it("lets go of a file that is not a photo, and says so", () => {
    const { actor } = start();
    actor.send({ type: "RECEIVED", draftId: "text", source: "gallery" });
    actor.send({ type: "FAILED", error: failure("invalid-data") });
    expect(actor.getSnapshot()).toMatchObject({
      value: "choosing",
      context: { draftId: null, error: { code: "invalid-data" } },
    });
    expect(release).toHaveBeenLastCalledWith("text");
  });

  it("does not let go of the photo while it is being saved, and does when it is given up", async () => {
    const { actor, reach } = start();
    actor.send({ type: "PICK", source: "camera" });
    await reach("reviewing");
    save.mockRejectedValueOnce(failure("unknown"));
    actor.send({ type: "SAVE", request });
    actor.send({ type: "CANCEL" });
    expect(actor.getSnapshot().value).toBe("saving");
    await reach("reviewing");
    actor.send({ type: "CANCEL" });
    expect(actor.getSnapshot()).toMatchObject({ value: "cancelled", context: { draftId: null } });
    expect(release).toHaveBeenLastCalledWith("first");
    actor.send({ type: "START" });
    expect(actor.getSnapshot().value).toBe("choosing");
  });
});
