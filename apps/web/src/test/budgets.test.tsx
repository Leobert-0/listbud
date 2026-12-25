import { initI18n } from "@listbud/i18n";
import { toast } from "@listbud/ui";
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
  return () => {
    // An old message would offer its own Undo in the next test.
    toast.dismiss();
    vi.useRealTimers();
  };
});

// jsdom never ends the closing animation of a sheet, so the page behind it stays hidden for getByRole.
// What is hidden itself has no name either, and is found by its label or its text.
const button = (name: string | RegExp) => screen.findByRole("button", { name, hidden: true });
const bars = async () => within(await screen.findByLabelText("Budgets"));
/** The limit as it is written, such as "₱6,000.00". */
const limits = async () =>
  (await bars())
    .getAllByRole("listitem", { hidden: true })
    .map((row) => [...row.querySelectorAll("[aria-hidden]")].findLast(({ textContent }) => textContent)?.textContent);

describe("budgets", () => {
  it("changes a limit from the chosen month on, and can undo it", async () => {
    const { user } = openApp("/budgets");
    await user.click((await bars()).getByRole("button", { name: /Groceries/ }));
    const amount = await screen.findByLabelText("Limit for a month");
    expect(amount).toHaveProperty("value", "6,000.00");
    await user.clear(amount);
    await user.type(amount, "9000");
    await user.click(await button("Save budget"));
    await waitFor(async () => expect(await limits()).toEqual(["₱9,000.00"]));

    await user.click(screen.getByLabelText("Month before"));
    await waitFor(async () => expect(await limits()).toEqual(["₱6,000.00"]));
    await user.click(screen.getByLabelText("Month after"));
    await waitFor(async () => expect(await limits()).toEqual(["₱9,000.00"]));

    await user.click(await button("Undo"));
    await waitFor(async () => expect(await limits()).toEqual(["₱6,000.00"]));
  });

  it("adds a budget over all spending, which comes first and is not offered twice", async () => {
    const { user } = openApp("/budgets");
    await user.click(await button("Add a budget"));
    expect(screen.queryByRole("button", { name: "Groceries" })).toBeNull();
    await user.click(await button("All spending"));
    await user.type(await screen.findByLabelText("Limit for a month"), "50000");
    await user.click(await button("Save budget"));
    await waitFor(async () => expect(await limits()).toEqual(["₱50,000.00", "₱6,000.00"]));
    await user.click(screen.getByText("Add a budget"));
    await screen.findByText("What is the budget for?");
    expect(screen.queryByRole("button", { name: "All spending" })).toBeNull();
  });

  it("does not save a budget without an amount", async () => {
    const { user } = openApp("/budgets");
    await user.click(await button("Add a budget"));
    await user.click(await button("Eating out"));
    await user.click(await button("Save budget"));
    expect(await screen.findByLabelText("Limit for a month")).toHaveProperty("ariaInvalid", "true");
    expect(await limits()).toEqual(["₱6,000.00"]);
  });

  it("removes a budget from every month, and can undo it", async () => {
    const { user } = openApp("/budgets");
    await user.click((await bars()).getByRole("button", { name: /Groceries/ }));
    await user.click(await button("Remove budget"));
    await screen.findByText(/^Set a limit for a category/);
    await user.click(await button("Undo"));
    await waitFor(async () => expect(await limits()).toEqual(["₱6,000.00"]));
  });

  it.each(["member", "viewer"] as const)("shows a %s the budgets without a way to change them", async (sampleRole) => {
    useSession.setState({ sampleRole });
    openApp("/budgets");
    expect(await limits()).toEqual(["₱6,000.00"]);
    expect((await bars()).queryByRole("button")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a budget" })).toBeNull();
  });

  it("is on Home when it is nearly used, and opens from there", async () => {
    const { user, path } = openApp("/");
    await user.click((await bars()).getByRole("button", { name: /Groceries/ }));
    await waitFor(() => expect(path()).toBe("/budgets"));
  });

  it("keeps the month of Reports", async () => {
    const { user, path } = openApp("/reports?month=2026-10");
    await user.click((await bars()).getByRole("button", { name: /Groceries/ }));
    await waitFor(() => expect(path()).toBe("/budgets"));
    await button(/^Choose a month.*October$/);
  });
});
