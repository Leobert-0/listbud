import type { CameraAdapter, PickedImage } from "@listbud/device";
import { err, ok, type Result } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

const discard = vi.fn(async () => undefined);
const photo = (): Result<PickedImage> => ok({ blob: new Blob(["photo"], { type: "image/jpeg" }), discard });
const failure = (code: "cancelled" | "permission-denied") =>
  err({ code, messageKey: code === "cancelled" ? "errors:camera.cancelled" : "errors:camera.denied", context: "test" });

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  discard.mockClear();
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
});

const row = (name: string) => screen.findByRole("button", { name });

describe("capturing a receipt", () => {
  it("shows the photo that was taken", async () => {
    const { user, camera, path } = openApp("/receipts", "/capture");
    camera.take.mockResolvedValue(photo());
    await user.click(await row("Take photo"));
    expect((await screen.findByAltText<HTMLImageElement>("Your photo of the receipt")).src).toBe("blob:photo");
    expect(path()).toBe("/capture/review");
  });

  it("stays on the choice when the camera was closed, and explains when it is not allowed", async () => {
    const { user, camera } = openApp("/receipts", "/capture");
    camera.take.mockResolvedValueOnce(failure("cancelled"));
    await user.click(await row("Take photo"));
    await waitFor(() => expect(camera.take).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/camera/i)).toBeNull();
    camera.take.mockResolvedValueOnce(failure("permission-denied"));
    await user.click(await row("Take photo"));
    await screen.findByText(/^ListBud may not use the camera/);
    camera.choose.mockResolvedValueOnce(photo());
    await user.click(await row("Choose photo"));
    await screen.findByAltText("Your photo of the receipt");
  });

  it("goes back to the choice with a reason when the file is not a photo", async () => {
    const { user, camera, path } = openApp("/receipts", "/capture");
    camera.choose.mockResolvedValue(photo());
    await user.click(await row("Choose photo"));
    // jsdom loads no images, so the browser's complaint is sent by hand.
    fireEvent.error(await screen.findByAltText("Your photo of the receipt"));
    await screen.findByText("This file could not be opened as a photo. Choose another one.");
    expect(path()).toBe("/capture");
    expect(discard).toHaveBeenCalledTimes(1);
  });

  it("opens the photo that Android gives back after it closed the app", async () => {
    let giveBack: Parameters<CameraAdapter["onRestored"]>[0] = () => undefined;
    const { path } = openAppWith(createMemoryHistory({ initialEntries: ["/"] }), {
      onCamera: {
        onRestored: (listener) => {
          giveBack = listener;
          return () => undefined;
        },
      },
    });
    await screen.findByRole("navigation", { name: "Main" });
    act(() => giveBack(photo()));
    await screen.findByAltText("Your photo of the receipt");
    expect(path()).toBe("/capture/review");
  });

  it("asks for a photo when the review is opened without one", async () => {
    const { path } = openApp("/capture/review");
    await row("Take photo");
    expect(path()).toBe("/capture");
  });

  it("sends a viewer home", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { path } = openApp("/capture");
    await waitFor(() => expect(path()).toBe("/"));
  });
});
