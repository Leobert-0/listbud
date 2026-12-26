import { createMockNotifications, type NotificationPermission } from "@listbud/device";
import { initI18n } from "@listbud/i18n";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openAppWith } from "./openApp";

/** Eight in the morning in Manila. */
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  usePreferences.setState({ ...usePreferences.getInitialState(), started: true, askedForReminders: true });
  await initI18n("en");
  return () => vi.useRealTimers();
});

const open = (permission: NotificationPermission, path = "/reminders", answer?: "granted" | "denied") =>
  openAppWith(createMemoryHistory({ initialEntries: ["/", path] }), {
    notifications: createMockNotifications(permission, answer),
  });
const isOff = () => screen.queryByText("Reminders are off. Bills still show here by due date.");

describe("Reminders", () => {
  it("lists the coming reminders by day, and opens the bill of one", async () => {
    const { user, path } = open("granted");
    await screen.findByRole("heading", { name: "Coming reminders" });
    expect(isOff()).toBeNull();
    const [row] = screen.getAllByRole("button", { name: /Due/ });
    await user.click(row as HTMLElement);
    await waitFor(() => expect(path()).toMatch(/^\/bills\/.+/));
  });

  it("shows the first four days until somebody wants all", async () => {
    const { user } = open("granted");
    const all = await screen.findByRole("button", { name: "Show all reminders" });
    const days = () =>
      screen.getAllByRole("list").filter((list) => within(list).queryAllByRole("button", { name: /Due/ }).length > 0);
    expect(days()).toHaveLength(4);
    await user.click(all);
    expect(days().length).toBeGreaterThan(4);
  });

  it("asks Android when it may still be asked", async () => {
    const { user, notifications } = open("ask");
    await user.click(await screen.findByRole("button", { name: "Turn on reminders" }));
    await waitFor(() => expect(isOff()).toBeNull());
    await waitFor(() => expect(notifications.scheduled().length).toBeGreaterThan(0));
  });

  it("opens the settings of the phone after a refusal, and sees what was changed there", async () => {
    const { user, notifications } = open("denied");
    await user.click(await screen.findByRole("button", { name: "Open settings" }));
    expect(notifications.timesInSettings()).toBe(1);
    notifications.setPermission("granted");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await waitFor(() => expect(isOff()).toBeNull());
  });

  it("in a browser, says that they come from the phone and leaves out what has no effect", async () => {
    open("none");
    await screen.findByRole("heading", { name: "Coming reminders" });
    expect(screen.queryByRole("button", { name: /settings|Turn on/ })).toBeNull();
    expect(screen.queryByRole("switch", { name: /Hide amounts/ })).toBeNull();
    screen.getByText("For a new bill, remind me");
  });

  it("gives a viewer no choice about new bills", async () => {
    useSession.setState({ sampleRole: "viewer" });
    open("granted");
    await screen.findByRole("switch", { name: /Hide amounts/ });
    expect(screen.queryByText("For a new bill, remind me")).toBeNull();
  });
});

describe("the settings of reminders", () => {
  it("move the notifications to another time and take the amounts out", async () => {
    const { user, notifications } = open("granted");
    await user.click(await screen.findByRole("button", { name: /^Time/ }));
    await user.click(await screen.findByRole("button", { name: /^6:00\sPM$/ }));
    // 18:00 in Manila.
    await waitFor(() =>
      expect(notifications.scheduled().every(({ fireAt }) => fireAt.toISOString().endsWith("T10:00:00.000Z"))).toBe(
        true,
      ),
    );
    expect(notifications.scheduled().some(({ body }) => body.includes("₱"))).toBe(true);
    // The page is there again once the sheet with the times has closed.
    await user.click(await screen.findByRole("switch", { name: /Hide amounts/ }));
    await waitFor(() => expect(notifications.scheduled().some(({ body }) => body.includes("₱"))).toBe(false));
  });

  it("are what a new bill starts with, also after a category is chosen", async () => {
    const { user, unmount } = open("granted");
    await user.click(await screen.findByRole("checkbox", { name: "3 days before" }));
    unmount();
    const form = open("granted", "/bills/new");
    await form.user.click(await screen.findByRole("radio", { name: "Internet" }));
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "3 days before" }).checked).toBe(false);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "1 day before" }).checked).toBe(true);
  });
});

describe("Home without notifications", () => {
  it("lists the reminders of today, which a phone with notifications does not", async () => {
    const browser = open("none", "/");
    await screen.findByRole("heading", { name: "Bills this month" });
    const shown = screen.queryByRole("list", { name: "Reminders for today" });
    browser.unmount();
    open("granted", "/");
    await screen.findByRole("heading", { name: "Bills this month" });
    expect(screen.queryByRole("list", { name: "Reminders for today" })).toBeNull();
    expect(shown).not.toBeNull();
  });
});
