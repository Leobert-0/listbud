import { newId } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { createBrowserHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDrafts } from "@/stores/drafts";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: { expense: true } });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

const amount = () => screen.findByLabelText<HTMLInputElement>("Amount");
const radio = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });
const save = () => screen.getByRole("button", { name: "Save expense" });
const today = async () => within(await screen.findByRole("list", { name: "Today" }));

describe("a new expense", () => {
  it("needs an amount and a category, and starts with today, this person and the last method", async () => {
    const { user, path } = openApp("/expenses", "/expenses/new");
    const field = await amount();
    expect(document.activeElement).toBe(field);
    expect([radio("Today").checked, radio("Liza").checked, radio("GCash").checked]).toEqual([true, true, true]);
    await user.type(await amount(), "640.50");
    await user.click(radio("Groceries"));
    await user.click(save());
    await waitFor(() => expect(path()).toBe("/expenses"));
    await (await today()).findByRole("button", { name: /^Groceries.*640 pesos and 50 centavos/ });
    await screen.findByText("Expense saved");
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await waitFor(() => expect(path()).toBe("/expenses/new"));
    expect((await amount()).value).toBe("");
  });

  it("says what is missing, and refuses a day that has not come", async () => {
    const { user, path } = openApp("/expenses", "/expenses/new");
    await amount();
    fireEvent.change(screen.getByLabelText("Choose a date"), { target: { value: "2026-12-26" } });
    await user.click(save());
    await screen.findByText("Enter an amount above zero");
    screen.getByText("Choose a category");
    screen.getByText("Choose today or an earlier day");
    expect(document.activeElement).toBe(await amount());
    expect(path()).toBe("/expenses/new");
  });

  it("puts the most used categories first", async () => {
    openApp("/expenses/new");
    await amount();
    const chips = within(screen.getByRole("group", { name: "Category" })).getAllByRole("radio");
    expect(chips.slice(0, 2).map((chip) => chip.closest("label")?.textContent)).toEqual([
      "Groceries",
      "Transport and fuel",
    ]);
  });

  it("keeps what was typed when the person leaves, and can start over", async () => {
    const first = openApp("/expenses", "/expenses/new");
    await first.user.type(await amount(), "99");
    await first.user.type(screen.getByLabelText(/^Shop/), "Kanto Burger");
    await first.user.click(screen.getByRole("button", { name: "Back" }));
    await waitFor(() => expect(first.path()).toBe("/expenses"));
    first.unmount();

    const { user } = openApp("/expenses/new");
    expect((await amount()).value).toBe("99.00");
    expect(screen.getByLabelText<HTMLInputElement>(/^Shop/).value).toBe("Kanto Burger");
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect((await amount()).value).toBe("");
    expect(screen.queryByText("This is what you typed earlier today.")).toBeNull();
    expect(useDrafts.getState().drafts.expense).toBeUndefined();
  });

  it("forgets a draft of yesterday, and one that was saved", async () => {
    const values = { amountCentavos: 99_00, categoryId: "health", spentOn: "2026-12-24", merchant: "" };
    useDrafts.setState({ drafts: { expense: { day: "2026-12-24", id: newId(), values } } });
    const { user, path } = openApp("/expenses", "/expenses/new");
    expect((await amount()).value).toBe("");
    await user.type(await amount(), "12");
    await user.click(radio("Health and medicine"));
    await user.click(save());
    await waitFor(() => expect(path()).toBe("/expenses"));
    expect(useDrafts.getState().drafts.expense).toBeUndefined();
  });
});

describe("the keyboard of a slow phone", () => {
  const top = (value: number) => ({ top: value, bottom: value + 40 }) as DOMRect;

  it("brings the field back when Android scrolls it under the title bar, until the person touches the screen", async () => {
    const { system } = openApp("/expenses/new");
    const field = await amount();
    field.scrollIntoView = vi.fn();
    field.getBoundingClientRect = () => top(-13);
    act(() => system.setKeyboard(true));
    fireEvent.scroll(window);
    expect(field.scrollIntoView).toHaveBeenCalledTimes(1);

    field.getBoundingClientRect = () => top(120);
    fireEvent.scroll(window);
    expect(field.scrollIntoView).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(window);
    field.getBoundingClientRect = () => top(-13);
    fireEvent.scroll(window);
    expect(field.scrollIntoView).toHaveBeenCalledTimes(1);
  });
});

describe("editing an expense", () => {
  const openEdit = async (app = openApp("/expenses")) => {
    await app.user.click((await today()).getAllByRole("button")[0] as HTMLElement);
    await app.user.click(await screen.findByRole("button", { name: "More for this expense" }));
    await app.user.click(await screen.findByRole("menuitem", { name: "Edit expense" }));
    await amount();
    return app;
  };

  it("changes it, shows the change, and Undo brings the old one back", async () => {
    const { user, path } = await openEdit();
    const before = (await amount()).value;
    await user.clear(await amount());
    await user.type(await amount(), "1000");
    await user.click(save());
    await waitFor(() => expect(path()).toMatch(/^\/expenses\/[^/]+$/));
    await screen.findByText("₱1,000.00");
    const toast = document.querySelector<HTMLElement>("[data-sonner-toast][data-front=true]");
    await user.click(within(toast ?? document.body).getByRole("button", { name: "Undo" }));
    await screen.findByText(`₱${before}`);
  });

  it("asks before a change is lost, and does not touch the draft of a new one", async () => {
    // The memory history never asks on the way back.
    window.history.replaceState(null, "", "/expenses");
    const { user } = await openEdit(openAppWith(createBrowserHistory()));
    await user.type(screen.getByLabelText(/^Note/), "for the party");
    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByText("Leave without saving?");
    expect(useDrafts.getState().drafts.expense).toBeUndefined();
  });
});
