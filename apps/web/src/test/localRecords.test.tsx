import "fake-indexeddb/auto";
import { type ListBudDb, loadSampleHousehold, openDb } from "@listbud/data";
import { newId } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadDrafts, useDrafts } from "@/stores/drafts";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openLocalApp } from "./openApp";

let db: ListBudDb;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {}, rowsShown: {} });
  // The opposite of what the records say, in every test: the preference must not decide.
  usePreferences.setState({ started: true, language: "en", detailsOpen: {} });
  await initI18n("en");
  db = openDb(`test-${newId()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});
const fill = () => loadSampleHousehold(db, { seed: 1, today: "2026-12-25" });

describe("where the app opens", () => {
  it("is Welcome without a household, whatever the preference says", async () => {
    const { user, path } = openLocalApp(db, "/bills");
    await user.click(await screen.findByRole("link", { name: "Start on this device" }));
    await user.click(await screen.findByRole("button", { name: /^Create a household/ }));
    await user.type(await screen.findByLabelText("Household name"), "Cruz household");
    await user.type(screen.getByLabelText("Your name"), "Ana");
    await user.click(screen.getByRole("button", { name: "Create household" }));
    await screen.findByRole("heading", { name: "Cruz household" });
    expect(path()).toBe("/");
    expect(await db.households.count()).toBe(1);
  });

  it("is Home with a household, even when the preference was lost", async () => {
    await fill();
    usePreferences.setState({ started: false });
    const { path } = openLocalApp(db, "/welcome");
    await screen.findByRole("heading", { name: "Reyes household" });
    expect(path()).toBe("/");
  });

  it("says so when the records cannot be read, and does not offer to start again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await fill();
    const read = vi.spyOn(db.syncState, "get").mockRejectedValue(new Error("broken"));
    const { user } = openLocalApp(db, "/");
    await screen.findByText(/^Your records could not be reached/);
    expect(screen.queryByText("Start on this device")).toBeNull();
    read.mockRestore();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("heading", { name: "Reyes household" });
  });

  it("does not pretend that somebody signed in", async () => {
    const { user, path } = openLocalApp(db, "/sign-in");
    await user.type(await screen.findByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "x");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByText(/^Accounts are not ready yet/);
    expect(path()).toBe("/sign-in");
  });
});

describe("records", () => {
  it("are still there after the app was closed, with a deleted one back after Undo", async () => {
    await fill();
    const first = openLocalApp(db, "/expenses", "/expenses/new");
    await first.user.type(await screen.findByLabelText("Amount"), "77.25");
    await first.user.click(screen.getByRole("radio", { name: "Groceries" }));
    await first.user.click(screen.getByRole("button", { name: "Save expense" }));
    await waitFor(() => expect(first.path()).toBe("/expenses"));
    await screen.findByText("₱77.25");
    first.unmount();

    const saved = (await db.expenses.toArray()).find(({ amountCentavos }) => amountCentavos === 77_25);
    const { user } = openLocalApp(db, "/expenses", `/expenses/${saved?.id}`);
    await user.click(await screen.findByRole("button", { name: "More for this expense" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete expense" }));
    await waitFor(async () => expect((await db.expenses.get(saved?.id ?? ""))?.deletedAt).not.toBeNull());
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(async () => expect((await db.expenses.get(saved?.id ?? ""))?.deletedAt).toBeNull());
  });
});

describe("a new bill that was not saved", () => {
  it("is offered again after the app was closed, and starting over makes another bill", async () => {
    await fill();
    const first = openLocalApp(db, "/bills", "/bills/new");
    fireEvent.click(await screen.findByRole("radio", { name: "Water" }));
    fireEvent.change(await screen.findByLabelText(/^Amount/), { target: { value: "498.12" } });
    await waitFor(() => expect(useDrafts.getState().drafts.bill?.values.amountCentavos).toBe(498_12));
    first.unmount();
    // The app starts again: only what is on the device is left.
    await waitFor(() => expect(localStorage.getItem("CapacitorStorage.listbud-drafts")).toContain("49812"));
    const onDevice = localStorage.getItem("CapacitorStorage.listbud-drafts") ?? "";
    useDrafts.setState({ drafts: {} });
    await waitFor(() => expect(localStorage.getItem("CapacitorStorage.listbud-drafts")).not.toContain("49812"));
    localStorage.setItem("CapacitorStorage.listbud-drafts", onDevice);
    await loadDrafts();

    openLocalApp(db, "/bills", "/bills/new");
    await screen.findByText("This is what you typed earlier today.");
    expect(screen.getByLabelText<HTMLInputElement>(/^Amount/).value).toBe("498.12");
    const before = useDrafts.getState().drafts.bill?.id;
    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByLabelText<HTMLInputElement>(/^Amount/).value).toBe("");
    fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: "5" } });
    await waitFor(() => expect(useDrafts.getState().drafts.bill?.id).toBeDefined());
    expect(useDrafts.getState().drafts.bill?.id).not.toBe(before);
  });
});

describe("a long list", () => {
  it("shows whole days up to about 100 rows, and the rest when asked", async () => {
    await fill();
    const [one] = await db.expenses.toArray();
    if (!one) throw new Error("the sample has expenses");
    await db.expenses.clear();
    await db.expenses.bulkAdd(
      Array.from({ length: 250 }, (_, index) => ({
        ...one,
        id: `x${index}`,
        spentOn: `2026-12-${String(24 - Math.floor(index / 15)).padStart(2, "0")}`,
      })),
    );
    const { user } = openLocalApp(db, "/expenses");
    const more = await screen.findByRole("button", { name: "Show more" });
    const rows = () => within(screen.getByRole("main")).getAllByRole("listitem").length;
    // Seven days of 15.
    expect(rows()).toBe(105);
    await user.click(more);
    expect(rows()).toBe(210);
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(rows()).toBe(250);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});
