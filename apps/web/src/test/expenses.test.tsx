import { initI18n } from "@listbud/i18n";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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

/** jsdom never ends the closing animation of a sheet, so the page stays hidden behind it for getByRole. */
const page = () => within(screen.getByRole("main", { hidden: true }));
const headings = () =>
  page()
    .getAllByRole("heading", { level: 2, hidden: true })
    .map((heading) => heading.textContent);
const search = () => screen.findByLabelText<HTMLInputElement>("Search a shop or a note");

describe("the list of expenses", () => {
  it("starts with today, and groups by day", async () => {
    openApp("/expenses");
    await screen.findByRole("list", { name: "Today" });
    expect(headings().slice(0, 3)).toEqual(["Today", "Yesterday", expect.stringMatching(/^\w{3}, Dec \d+$/)]);
  });

  it("finds a shop, keeps the letters in the address, and says when nothing matches", async () => {
    const { user } = openApp("/expenses");
    await user.type(await search(), "tibay");
    await waitFor(() =>
      expect(
        screen.getAllByRole("listitem").filter((row) => !row.closest("nav") && !row.textContent?.includes("Tibay")),
      ).toEqual([]),
    );
    await user.type(await search(), "zz");
    await screen.findByText('No expenses match "tibayzz".');
    await user.click(screen.getByRole("button", { name: "Show all expenses" }));
    await screen.findByRole("list", { name: "Today" });
    expect((await search()).value).toBe("");
  });

  it("shows only last month, and one category", async () => {
    const { user } = openApp("/expenses");
    await user.click(await screen.findByRole("radio", { name: "Last month" }));
    await waitFor(() => expect(headings().every((day) => day?.includes("Nov"))).toBe(true));
    await user.click(screen.getByRole("button", { name: "Category" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Health and medicine" }));
    await page().findByRole("button", { name: "Health and medicine", hidden: true });
    await waitFor(() => expect(page().queryByText("Groceries")).toBeNull());
    expect(headings().every((day) => day?.includes("Nov"))).toBe(true);
  });

  it("takes two dates in any order", async () => {
    const { user } = openApp("/expenses");
    await user.click(await screen.findByRole("button", { name: "Choose dates" }));
    const sheet = within(await screen.findByRole("dialog"));
    fireEvent.change(sheet.getByLabelText("From"), { target: { value: "2026-12-20" } });
    fireEvent.change(sheet.getByLabelText("To"), { target: { value: "2026-12-10" } });
    await user.click(sheet.getByRole("button", { name: "Show these dates" }));
    await page().findByRole("button", { name: /^Dec\s10 to Dec\s20$/, hidden: true });
    await waitFor(() => {
      const days = headings().map((day) => Number(day?.replace(/\D/g, "")));
      expect(days.every((day) => day >= 10 && day <= 20)).toBe(true);
    });
  });

  it("keeps the filter when the person comes back to the tab", async () => {
    const { user } = openApp("/expenses");
    await user.click(await screen.findByRole("radio", { name: "Last month" }));
    await user.click(screen.getByRole("link", { name: /^Bills/ }));
    await screen.findByRole("list", { name: "December" });
    await user.click(screen.getByRole("link", { name: "Expenses" }));
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "Last month" })).checked).toBe(true);
  });
});

describe("one expense", () => {
  const open = async () => {
    const app = openApp("/expenses");
    const today = within(await screen.findByRole("list", { name: "Today" }));
    await app.user.click(today.getAllByRole("button")[0] as HTMLElement);
    await screen.findByText("Paid with");
    return app;
  };

  it("shows the receipt of a purchase", async () => {
    await open();
    const photo = await screen.findByRole("img", { name: "Photo 1 of the receipt" });
    expect(photo.getAttribute("src")).toMatch(/^data:image\/svg/);
    screen.getByText("Paid by");
  });

  it("is deleted from the menu, and comes back with Undo and its receipt", async () => {
    const { user, path } = await open();
    await user.click(screen.getByRole("button", { name: "More for this expense" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete expense" }));
    await waitFor(() => expect(path()).toBe("/expenses"));
    const before = await screen.findByText("Expense deleted");
    expect(before).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    const today = within(await screen.findByRole("list", { name: "Today" }));
    await user.click(today.getAllByRole("button")[0] as HTMLElement);
    await screen.findByRole("img", { name: "Photo 1 of the receipt" });
  });

  it("gives a viewer no menu, and says when an expense is gone", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { unmount } = await open();
    expect(screen.queryByRole("button", { name: "More for this expense" })).toBeNull();
    unmount();
    openApp("/expenses/missing");
    await screen.findByText("This is no longer here. Someone may have deleted it.");
  });
});
