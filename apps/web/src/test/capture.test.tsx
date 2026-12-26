import type { CameraAdapter, PickedImage } from "@listbud/device";
import { err, ok, type Result } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import type { PreparedReceipt, prepareReceipt } from "@listbud/receipts";
import { createBrowserHistory, createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

// jsdom has no canvas. The pixels are checked in tests/e2e.
const prepare = vi.hoisted(() => vi.fn<typeof prepareReceipt>());
vi.mock("@listbud/receipts", async (original) => ({
  ...(await original<typeof import("@listbud/receipts")>()),
  prepareReceipt: prepare,
}));
const prepared = (): Result<PreparedReceipt> => {
  const file = new Blob(["small photo"], { type: "image/jpeg" });
  return ok({ mimeType: "image/jpeg", file, thumbnail: file, width: 900, height: 2000 });
};

const discard = vi.fn(async () => undefined);
const photo = (): Result<PickedImage> => ok({ blob: new Blob(["photo"], { type: "image/jpeg" }), discard });
const failure = (code: "cancelled" | "permission-denied") =>
  err({ code, messageKey: code === "cancelled" ? "errors:camera.cancelled" : "errors:camera.denied", context: "test" });

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  discard.mockClear();
  prepare.mockReset();
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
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

  async function review(...start: Parameters<typeof openApp>) {
    const app = openApp(...start);
    app.camera.take.mockResolvedValue(photo());
    await app.user.click(await row("Take photo"));
    await screen.findByAltText("Your photo of the receipt");
    return app;
  }

  it("saves the photo for later, and says where it is", async () => {
    prepare.mockResolvedValue(prepared());
    const { user, path } = await review("/receipts", "/capture");
    await user.click(screen.getByRole("button", { name: "Rotate" }));
    await user.click(screen.getByRole("button", { name: "Use photo" }));
    await user.click(await row("Save for later"));
    await screen.findByText(/^Photo saved/);
    expect(prepare).toHaveBeenLastCalledWith(expect.any(Blob), 90);
    expect(path()).toBe("/receipts");
    expect(discard).toHaveBeenCalledTimes(1);
  });

  it("keeps the photo when saving fails, and then links it to a bill", async () => {
    prepare.mockResolvedValueOnce(err({ code: "storage-full", messageKey: "errors:files.failed", context: "test" }));
    const { user, path } = await review("/", "/capture");
    const linkToBill = async () => {
      await user.click(screen.getByRole("button", { name: "Use photo", hidden: true }));
      await user.click(await row("A bill"));
      await user.click(await screen.findByRole("button", { name: /Internet/ }));
    };
    await linkToBill();
    await screen.findByText("The photo could not be saved. Try again.");
    expect(screen.getByAltText("Your photo of the receipt")).toBeTruthy();
    expect(discard).not.toHaveBeenCalled();
    prepare.mockResolvedValue(prepared());
    await linkToBill();
    await screen.findByText(/^Photo added to .*Internet/);
    expect(path()).toBe("/");
  });

  it("starts a new expense with the photo", async () => {
    prepare.mockResolvedValue(prepared());
    const { user, path } = await review("/expenses", "/capture");
    await user.click(screen.getByRole("button", { name: "Use photo" }));
    await user.click(await row("New expense"));
    await user.type(await screen.findByLabelText("Amount"), "212.50");
    expect(path()).toBe("/expenses/new");
    await user.click(screen.getByRole("radio", { name: "Groceries", hidden: true }));
    await user.click(screen.getByRole("button", { name: "Save expense", hidden: true }));
    await waitFor(() => expect(path()).toBe("/expenses"));
    await user.click(await screen.findByRole("button", { name: /212 pesos and 50 centavos/, hidden: true }));
    await screen.findByAltText("Photo 1 of the receipt");
  });

  it("asks before the photo is given up", async () => {
    // Only the history of a browser asks before it goes back.
    window.history.replaceState(null, "", "/capture");
    const { user, camera, path } = openAppWith(createBrowserHistory());
    camera.take.mockResolvedValue(photo());
    await user.click(await row("Take photo"));
    await user.click(await row("Close"));
    await user.click(await row("Keep the photo"));
    expect(path()).toBe("/capture/review");
    await user.click(await row("Close"));
    await user.click(await row("Leave"));
    await waitFor(() => expect(discard).toHaveBeenCalledTimes(1));
    expect(path()).toBe("/");
  });

  it("asks for a photo when the review is opened without one", async () => {
    const { path } = openApp("/capture/review");
    await row("Take photo");
    expect(path()).toBe("/capture");
  });

  it("sends a viewer home", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { path } = openApp("/capture");
    // Waits for the screen and not only for its address: a test may not end while a screen loads.
    await screen.findByRole("heading", { name: "Internet is 5 days overdue" });
    expect(path()).toBe("/");
  });
});
