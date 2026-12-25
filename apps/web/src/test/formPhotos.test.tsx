import type { PickedImage } from "@listbud/device";
import { err, ok, type Result } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import type { prepareReceipt } from "@listbud/receipts";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDrafts } from "@/stores/drafts";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

// jsdom has no canvas. The pixels are checked in tests/e2e.
const prepare = vi.hoisted(() => vi.fn<typeof prepareReceipt>());
vi.mock("@listbud/receipts", async (original) => ({
  ...(await original<typeof import("@listbud/receipts")>()),
  prepareReceipt: prepare,
}));

const photo = (): Result<PickedImage> =>
  ok({ blob: new Blob(["photo"], { type: "image/jpeg" }), discard: async () => undefined });

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  const file = new Blob(["small photo"], { type: "image/jpeg" });
  prepare
    .mockReset()
    .mockResolvedValue(ok({ mimeType: "image/jpeg", file, thumbnail: file, width: 900, height: 2000 }));
  useDrafts.setState({ drafts: {} });
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: { bill: true } });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

type App = ReturnType<typeof openApp>;
// jsdom never ends the closing animation of a sheet, so the form stays hidden behind it for getByRole.
const button = (name: string | RegExp) => screen.findByRole("button", { name, hidden: true });

async function addPhoto({ user, camera }: App) {
  camera.take.mockResolvedValue(photo());
  await user.click(await button("Add a photo"));
  await user.click(await button("Take photo"));
  await screen.findByAltText("Your photo of the receipt");
  await user.click(await button("Use photo"));
}
const photosIn = () => screen.queryAllByRole("button", { name: /^Open photo/, hidden: true });

describe("a photo in the expense form", () => {
  it("keeps what was typed, and belongs to the expense once that is saved", async () => {
    const app = openApp("/expenses", "/expenses/new");
    await app.user.type(await screen.findByLabelText("Amount"), "212.50");
    await addPhoto(app);
    await waitFor(() => expect(photosIn()).toHaveLength(1));
    expect(app.path()).toBe("/expenses/new");
    expect(screen.getByLabelText<HTMLInputElement>("Amount").value).toBe("212.50");
    await app.user.click(screen.getByRole("radio", { name: "Groceries", hidden: true }));
    await app.user.click(await button("Save expense"));
    await waitFor(() => expect(app.path()).toBe("/expenses"));
    await app.user.click(await button(/212 pesos and 50 centavos/));
    await screen.findByAltText("Photo 1 of the receipt");
  });

  it("stays on the photo when saving it fails", async () => {
    prepare.mockResolvedValueOnce(err({ code: "storage-full", messageKey: "errors:files.failed", context: "test" }));
    const app = openApp("/expenses", "/expenses/new");
    await addPhoto(app);
    await screen.findByText("The photo could not be saved. Try again.");
    await app.user.click(await button("Use photo"));
    await waitFor(() => expect(photosIn()).toHaveLength(1));
  });

  it("asks before a photo is given up, and leaves the form alone", async () => {
    const app = openApp("/expenses", "/expenses/new");
    app.camera.take.mockResolvedValue(photo());
    await app.user.type(await screen.findByLabelText("Amount"), "95");
    await app.user.click(await button("Add a photo"));
    await app.user.click(await button("Take photo"));
    await app.user.click(await button("Close"));
    await app.user.click(await button("Keep the photo"));
    expect(screen.getByAltText("Your photo of the receipt")).toBeTruthy();
    await app.user.click(await button("Close"));
    await app.user.click(await button("Leave"));
    await waitFor(() => expect(screen.queryByAltText("Your photo of the receipt")).toBeNull());
    expect(screen.getByLabelText<HTMLInputElement>("Amount").value).toBe("95.00");
    expect(photosIn()).toHaveLength(0);
  });

  it("only unlinks a photo that is taken off, and Undo links it again", async () => {
    const { user, path } = openApp("/expenses");
    const today = within(await screen.findByRole("list", { name: "Today" }));
    await user.click(today.getAllByRole("button")[0] as HTMLElement);
    await screen.findByAltText("Photo 1 of the receipt");
    await user.click(await button("More for this expense"));
    await user.click(await screen.findByRole("menuitem", { name: "Edit expense" }));
    await user.click(await button("Remove photo 1"));
    await user.click(await button("Save expense"));
    await waitFor(() => expect(path()).not.toMatch(/edit$/));
    await waitFor(() => expect(screen.queryByAltText("Photo 1 of the receipt")).toBeNull());
    const [message] = await screen.findAllByText("Expense saved");
    await user.click(within(message?.closest("li") as HTMLElement).getByRole("button", { name: "Undo", hidden: true }));
    await screen.findByAltText("Photo 1 of the receipt");
  });
});

/** The latest due date of a bill comes first, or the one that still has to be paid. */
const openBill = async (name: RegExp, { user }: App) => {
  const [first] = await screen.findAllByRole("button", { name, hidden: true });
  await user.click(first as HTMLElement);
};

describe("a photo of a bill", () => {
  it("is added on the bill, and opens in the viewer", async () => {
    const app = openApp("/bills");
    await openBill(/^Internet/, app);
    await addPhoto(app);
    await waitFor(() => expect(photosIn()).toHaveLength(1));
    await app.user.click(await button("Open photo 1"));
    await screen.findByText(/^Bill due Dec/);
    expect(app.path()).toMatch(/^\/receipts\//);
  });

  it("is the proof of a payment", async () => {
    const app = openApp("/bills");
    await openBill(/^Internet/, app);
    await app.user.click(await screen.findByRole("link", { name: "Record payment", hidden: true }));
    await addPhoto(app);
    await waitFor(() => expect(photosIn()).toHaveLength(1));
    await app.user.click(await button("Save payment"));
    await waitFor(() => expect(app.path()).not.toMatch(/pay$/));
    await app.user.click(await button("Open photo 1"));
    await screen.findByText(/^Payment, Dec/);
  });

  it("goes with the first due date of a new bill", async () => {
    const app = openApp("/bills", "/bills/new");
    await app.user.click(await screen.findByRole("radio", { name: "Internet" }));
    await app.user.click(screen.getByRole("radio", { name: "Converge" }));
    await app.user.type(screen.getByLabelText("Amount"), "1500");
    fireEvent.change(screen.getByLabelText("First due date"), { target: { value: "2026-12-30" } });
    await addPhoto(app);
    await waitFor(() => expect(photosIn()).toHaveLength(1));
    await app.user.click(await button("Save bill"));
    await waitFor(() => expect(app.path()).toBe("/bills"));
    await app.user.click(await screen.findByRole("link", { name: "Receipts", hidden: true }));
    await app.user.click(await screen.findByRole("radio", { name: "Bills", hidden: true }));
    await waitFor(() => expect(document.querySelector("main ul li")?.textContent).toContain("Converge"));
  });

  it("gives a viewer nothing to add", async () => {
    useSession.setState({ sampleRole: "viewer" });
    await openBill(/^Electricity/, openApp("/bills"));
    await waitFor(() => expect(photosIn().length).toBeGreaterThan(0));
    expect(screen.queryByRole("button", { name: "Add a photo" })).toBeNull();
  });
});
