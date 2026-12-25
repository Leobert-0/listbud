import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

/** The search redraws the whole screen, so the lists are found again for every look. */
const tiles = () =>
  within(screen.getByRole("main"))
    .getAllByRole("listitem")
    .map((tile) => tile.textContent ?? "");
const search = () => screen.findByLabelText<HTMLInputElement>("Search a name or an amount");

describe("the receipts", () => {
  it("shows all of them by month, latest first, with the photo of each", async () => {
    openApp("/receipts");
    await screen.findByRole("list", { name: "December" });
    expect(tiles()).toHaveLength(12);
    expect(screen.getAllByRole("heading", { level: 2 })[0]?.textContent).toBe("December");
    await waitFor(() => {
      const photos = document.querySelectorAll("main li img");
      expect(photos).toHaveLength(12);
      for (const photo of photos) expect(photo.getAttribute("src")).toMatch(/^data:image\/svg/);
    });
  });

  it("filters by the kind of record, and keeps the filter in the tab", async () => {
    const { user } = openApp("/receipts");
    await user.click(await screen.findByRole("radio", { name: "Not linked yet" }));
    await waitFor(() => expect(tiles()).toEqual([expect.stringContaining("Not linked yet")]));
    await user.click(screen.getByRole("link", { name: /^Bills/ }));
    await user.click(await screen.findByRole("link", { name: "Receipts" }));
    await user.click(await screen.findByRole("radio", { name: "Payments" }));
    await waitFor(() => expect(tiles()).toHaveLength(3));
    for (const tile of tiles()) expect(tile).toContain("School fees");
  });

  it("finds a company and an amount, and says when nothing matches", async () => {
    const { user } = openApp("/receipts");
    await user.type(await search(), "meralco");
    await waitFor(() => expect(tiles().every((tile) => tile.includes("Electricity"))).toBe(true));
    await user.clear(await search());
    await user.type(await search(), "2,450.75");
    await waitFor(() => expect(tiles()).toEqual([expect.stringContaining("₱2,450.75")]));
    await user.type(await search(), "9");
    await screen.findByText('No receipts match "2,450.759".');
    await user.click(screen.getByRole("button", { name: "Show all receipts" }));
    await waitFor(() => expect(tiles()).toHaveLength(12));
    expect((await search()).value).toBe("");
  });

  it("puts the receipt of a deleted expense under Not linked yet", async () => {
    const { user } = openApp("/expenses");
    const today = within(await screen.findByRole("list", { name: "Today" }));
    await user.click(today.getAllByRole("button")[0] as HTMLElement);
    await user.click(await screen.findByRole("button", { name: "More for this expense" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete expense" }));
    await user.click(await screen.findByRole("link", { name: "Receipts" }));
    await user.click(await screen.findByRole("radio", { name: "Not linked yet" }));
    await waitFor(() => expect(tiles()).toHaveLength(2));
  });
});

/** The messages of an earlier test can still be there, so this looks for its own. */
const undo = async (message: string) => {
  const toast = (await screen.findAllByText(message)).at(0)?.closest("li") as HTMLElement;
  return within(toast).getByRole("button", { name: "Undo", hidden: true });
};

describe("one receipt", () => {
  const openLoose = async () => {
    const app = openApp("/receipts");
    await app.user.click(await screen.findByRole("radio", { name: "Not linked yet" }));
    await waitFor(() => expect(tiles()).toHaveLength(1));
    await app.user.click(within(screen.getByRole("main")).getByRole("button", { name: /Not linked yet/ }));
    await screen.findByRole("img", { name: "Photo of the receipt" });
    return app;
  };

  it("shows the record it belongs to, and opens it", async () => {
    const { user, path } = openApp("/receipts?show=payment");
    await user.click((await screen.findAllByRole("button", { name: /School fees/ }))[0] as HTMLElement);
    await screen.findByRole("img", { name: "Photo of the receipt" });
    await user.click(await screen.findByRole("button", { name: /^School fees\s*Payment, Dec/ }));
    await screen.findByRole("heading", { name: "School fees" });
    expect(path()).toMatch(/^\/bills\//);
  });

  it("is linked to a bill, and Undo takes that back", async () => {
    const { user } = await openLoose();
    await user.click(screen.getByRole("button", { name: "Link to a record" }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(sheet.queryByText("Save for later")).toBeNull();
    await user.click(sheet.getByRole("button", { name: "A bill" }));
    await user.click(await sheet.findByRole("button", { name: /^Internet/ }));
    await screen.findByText(/^Bill due Dec/);
    await user.click(await undo("Photo added to Internet"));
    await waitFor(() => expect(screen.queryByText(/^Bill due Dec/)).toBeNull());
  });

  it("goes along to a new expense", async () => {
    const { user, path } = await openLoose();
    await user.click(screen.getByRole("button", { name: "Link to a record" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "New expense" }));
    await waitFor(() => expect(path()).toBe("/expenses/new"));
  });

  it("is deleted from the menu, and comes back with Undo", async () => {
    const { user, path } = await openLoose();
    await user.click(screen.getByRole("button", { name: "More for this receipt" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete receipt" }));
    await waitFor(() => expect(path()).toBe("/receipts"));
    await screen.findByText("Every receipt is linked to a record.");
    await user.click(await undo("Receipt deleted"));
    await waitFor(() => expect(tiles()).toHaveLength(1));
  });

  it("is shared as a file whose name says only the day", async () => {
    const { user, share } = await openLoose();
    await user.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(share.shared().map(({ name }) => name)).toEqual(["receipt-2026-12-25.svg"]));
  });

  it("gives a viewer no menu and no link, and says when it is gone", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { unmount } = await openLoose();
    expect(screen.queryByRole("button", { name: "More for this receipt" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Link to a record" })).toBeNull();
    unmount();
    openApp("/receipts/missing");
    await screen.findByText("This is no longer here. Someone may have deleted it.");
  });
});
