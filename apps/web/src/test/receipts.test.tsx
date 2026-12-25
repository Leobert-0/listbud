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
