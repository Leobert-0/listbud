import { initI18n } from "@listbud/i18n";
import { createBrowserHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDrafts } from "@/stores/drafts";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

const TODAY = new Date("2026-12-25T04:00:00Z");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: TODAY });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: {} });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

const input = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label);
const save = () => screen.getByRole("button", { name: "Save bill" });
const setDate = (date: string) => fireEvent.change(input("First due date"), { target: { value: date } });

describe("adding a bill", () => {
  it("fills in what is usual, saves, and goes back to the list", async () => {
    const { user, path } = openApp("/bills", "/bills/new");
    await user.click(await screen.findByRole("radio", { name: "Internet" }));
    expect(input("Name").value).toBe("Internet");
    await user.click(screen.getByRole("radio", { name: "Converge" }));
    expect(input("Name").value).toBe("Converge");
    await user.type(input("Amount"), "1500");
    setDate("2026-12-30");
    screen.getByText("Next: Jan 30, Feb 28, Mar 30");
    await user.click(save());

    await waitFor(() => expect(path()).toBe("/bills"));
    const december = within(await screen.findByRole("list", { name: "December" }));
    const row = await december.findByRole("button", { name: /^Converge/ });
    expect(row.textContent).toContain("₱1,500.00");
    expect(row.textContent).toContain("In 5 days");
    await screen.findByText("Bill saved");
  });

  it("does not need an amount for electricity, and gives a typed one to the first bill only", async () => {
    const { user, path } = openApp("/bills", "/bills/new");
    await user.click(await screen.findByRole("radio", { name: "Electricity" }));
    expect(screen.getByRole("switch", { name: "The amount changes every time" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    await user.click(screen.getByRole("radio", { name: "Meralco" }));
    await user.type(input(/^Amount/), "2,100.50");
    setDate("2026-12-29");
    await user.click(save());

    await waitFor(() => expect(path()).toBe("/bills"));
    const january = within(await screen.findByRole("list", { name: "January 2027" }));
    await waitFor(() => expect(january.getByRole("button", { name: /^Meralco/ }).textContent).toContain("Not set yet"));
    const december = within(screen.getByRole("list", { name: "December" }));
    expect(december.getByRole("button", { name: /^Meralco/ }).textContent).toContain("₱2,100.50");
  });

  it("shows every problem, goes to the first, and clears each one when it is right", async () => {
    const { user, path } = openApp("/bills/new");
    await user.click(await screen.findByRole("button", { name: "Save bill" }));
    await screen.findByText("Choose a category");
    screen.getByText("Enter a name");
    screen.getByText("Enter an amount above zero");
    screen.getByText("Choose a valid date");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Electricity" }));

    await user.click(screen.getByRole("radio", { name: /^Rent/ }));
    await waitFor(() => expect(screen.queryByText("Choose a category")).toBeNull());
    await waitFor(() => expect(screen.queryByText("Enter a name")).toBeNull());
    expect(path()).toBe("/bills/new");
  });

  it("keeps a name and a choice that the person made when the category changes", async () => {
    const { user } = openApp("/bills/new");
    await user.click(await screen.findByRole("radio", { name: /^Rent/ }));
    await user.clear(input("Name"));
    await user.type(input("Name"), "Condo dues");
    await user.click(screen.getByRole("radio", { name: "Every 3 months" }));
    await user.click(screen.getByRole("radio", { name: "Water" }));
    expect(input("Name").value).toBe("Condo dues");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Every 3 months" }).checked).toBe(true);
  });

  it("warns about overdue bills that a date in the past would add", async () => {
    openApp("/bills/new");
    await screen.findByRole("radio", { name: /^Rent/ });
    setDate("2026-10-24");
    screen.getByText("This adds 3 bills that are already overdue.");
  });

  it("forgets the draft when the person chose to leave without saving", async () => {
    window.history.replaceState(null, "", "/bills");
    // The history in memory never asks a blocker, so this uses the browser's, as the app does.
    const history = createBrowserHistory();
    const { user, pressBack, path } = openAppWith(history);
    await screen.findByRole("list", { name: "December" });
    await act(async () => history.push("/bills/new"));
    await user.click(await screen.findByRole("radio", { name: /^Rent/ }));
    expect(useDrafts.getState().drafts.bill).toBeDefined();
    await pressBack();
    await user.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() => expect(path()).toBe("/bills"));
    expect(useDrafts.getState().drafts.bill).toBeUndefined();
    history.destroy();
  });

  it("sends a viewer home", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { path } = openApp("/bills/new");
    await waitFor(() => expect(path()).toBe("/"));
  });
});

describe("editing a bill", () => {
  it("opens with the bill, saves the change, and does not add a second one", async () => {
    const first = openApp("/bills");
    await first.user.click(await screen.findByRole("button", { name: /^Internet.*Overdue/ }));
    await waitFor(() => expect(first.path()).toMatch(/^\/bills\/.+/));
    const edit = `${first.path()}/edit`;
    first.unmount();

    const { user, path } = openApp("/bills", edit);
    // The name is also the title while the form is still loading, so wait for a field.
    await screen.findByLabelText("Name");
    screen.getByRole("heading", { level: 1, name: "Internet" });
    expect(input("Name").value).toBe("Internet");
    expect(input("Amount").value).toBe("1,699.00");
    await user.clear(input("Name"));
    await user.type(input("Name"), "Home internet");
    await user.click(save());
    await waitFor(() => expect(path()).toBe("/bills"));
    const december = within(await screen.findByRole("list", { name: "December" }));
    await december.findByRole("button", { name: /^Home internet/ });
    expect(december.queryByRole("button", { name: /^Internet/ })).toBeNull();
  });

  it("says when the bill is not there", async () => {
    openApp("/bills/missing/edit");
    await screen.findByText("This is no longer here. Someone may have deleted it.");
  });
});
