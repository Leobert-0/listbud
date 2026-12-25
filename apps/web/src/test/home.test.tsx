import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
});

describe("Home with the sample household", () => {
  it("puts the overdue bill in the card, and opens its payment", async () => {
    const { user, path } = openApp("/");
    await screen.findByRole("heading", { name: "Internet is 5 days overdue" });
    await user.click(screen.getByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(path()).toMatch(/^\/bills\/.+\/pay$/));
  });

  it("lists the overdue bill first and three expenses", async () => {
    openApp("/");
    const bills = await screen.findByRole("list", { name: "Bills this month" });
    const [first] = within(bills).getAllByRole("listitem");
    expect(first?.textContent).toContain("Internet");
    expect(first?.textContent).toContain("Overdue");
    expect(within(screen.getByRole("list", { name: "Latest expenses" })).getAllByRole("listitem")).toHaveLength(3);
    expect(within(screen.getByRole("list", { name: /^Spending in the last/ })).getAllByRole("listitem")).toHaveLength(
      6,
    );
  });

  it("asks about what is overdue", async () => {
    const { user, path } = openApp("/");
    await user.click(await screen.findByRole("button", { name: "Ask about your records What's overdue?" }));
    await waitFor(() => expect(path()).toBe("/ask"));
  });

  it("gives a viewer the bill without a button", async () => {
    useSession.setState({ sampleRole: "viewer" });
    openApp("/");
    await screen.findByRole("heading", { name: "Internet is 5 days overdue" });
    await screen.findByRole("link", { name: "Settings, Nena" });
    expect(screen.queryByRole("button", { name: "Record payment" })).toBeNull();
  });
});

describe("Home for a new household", () => {
  it("says what to add first, and shows no empty chart or list", async () => {
    usePreferences.setState({ started: false });
    const { user, path } = openApp("/welcome/household?step=create");
    await user.type(await screen.findByLabelText("Household name"), "Cruz household");
    await user.type(screen.getByLabelText("Your name"), "Ana");
    await user.click(screen.getByRole("button", { name: "Create household" }));

    await screen.findByRole("heading", { name: "Add your first bill to see what is due next." });
    screen.getByText("What you spend will show here, latest first.");
    expect(screen.queryByRole("heading", { name: "Bills this month" })).toBeNull();
    expect(screen.queryByRole("list", { name: /^Spending/ })).toBeNull();
    await user.click(await screen.findByRole("button", { name: "Add a bill" }));
    await waitFor(() => expect(path()).toBe("/bills/new"));
  });
});
