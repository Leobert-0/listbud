import "fake-indexeddb/auto";
import { createLocalRepositories, openDb } from "@listbud/data";
import { createMockNotifications } from "@listbud/device";
import { newId } from "@listbud/domain";
import { changeLanguage, initI18n } from "@listbud/i18n";
import { toast } from "@listbud/ui";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

/** Eight in the morning in Manila. */
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: {}, askedForReminders: false });
  await initI18n("en");
  return () => {
    toast.dismiss();
    vi.useRealTimers();
  };
});

type App = ReturnType<typeof openApp>;
const titles = ({ notifications }: App) => notifications.scheduled().map(({ title }) => title);
/** Of the notifications that are about this bill. */
const about = (app: App, name: string) => titles(app).filter((title) => title.includes(name));
const comeBack = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));

async function addInternet(app: App) {
  const { user } = app;
  await user.click(await screen.findByRole("radio", { name: "Internet" }));
  await user.clear(screen.getByLabelText("Name"));
  await user.type(screen.getByLabelText("Name"), "Village wifi");
  await user.type(screen.getByLabelText("Amount"), "1500");
  fireEvent.change(screen.getByLabelText("First due date"), { target: { value: "2026-12-30" } });
  await user.click(screen.getByRole("button", { name: "Save bill" }));
}

describe("what the phone will show", () => {
  it("follows a new bill, its payment, and the undo of that", async () => {
    const app = openApp("/bills", "/bills/new");
    await addInternet(app);
    const planned = [
      "Village wifi is due in 3 days",
      "Village wifi is due tomorrow",
      "Village wifi is due today",
      "Village wifi is due in 3 days",
      "Village wifi is due tomorrow",
      "Village wifi is due today",
    ];
    await waitFor(() => expect(about(app, "Village wifi")).toEqual(planned));
    const first = app.notifications.scheduled().find(({ title }) => title.startsWith("Village wifi"));
    expect(first?.body).toBe("₱1,500.00");
    expect(first?.fireAt.toISOString()).toBe("2026-12-27T01:00:00.000Z");

    const { user } = app;
    const row = await screen.findAllByRole("button", { name: /^Village wifi/ });
    await user.click(row[0] as HTMLElement);
    await user.click(await screen.findByRole("link", { name: "Record payment" }));
    await user.click(await screen.findByRole("button", { name: "Save payment" }));
    await waitFor(() => expect(about(app, "Village wifi")).toEqual(planned.slice(3)));
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(about(app, "Village wifi")).toEqual(planned));
  });

  it("changes with the language and with the time", async () => {
    const app = openApp("/");
    await waitFor(() => expect(titles(app).length).toBeGreaterThan(0));
    const [first] = app.notifications.scheduled();
    await act(() => changeLanguage("fil"));
    await waitFor(() => expect(app.notifications.scheduled()[0]?.title).toMatch(/bayaran/));
    // The phone was in a pocket until the first one had arrived.
    vi.setSystemTime(new Date((first?.fireAt.getTime() ?? 0) + 1000));
    comeBack();
    await waitFor(() => expect(app.notifications.scheduled()[0]?.fireAt).not.toEqual(first?.fireAt));
  });
});

describe("a tap on a reminder", () => {
  it("opens the bill at that due date, and Bills when it is about several or about one that is gone", async () => {
    const app = openApp("/");
    await waitFor(() => expect(titles(app).length).toBeGreaterThan(0));
    const one = app.notifications.scheduled().find(({ billPeriodId }) => billPeriodId !== null);
    act(() => app.notifications.open({ billPeriodId: one?.billPeriodId ?? "", daysBefore: 1 }));
    await screen.findByRole("link", { name: "Record payment" });
    expect(app.path()).toBe(`/bills/${one?.billPeriodId?.split("_")[0]}`);
    act(() => app.notifications.open({ billPeriodId: null, daysBefore: 0 }));
    await waitFor(() => expect(app.path()).toBe("/bills"));
    act(() => app.notifications.open({ billPeriodId: "gone_2026-12-28", daysBefore: 0 }));
    await waitFor(() => expect(app.path()).toBe("/bills"));
  });
});

describe("asking for permission", () => {
  const openAsking = (answer: "granted" | "denied") =>
    openAppWith(createMemoryHistory({ initialEntries: ["/bills"] }), {
      notifications: createMockNotifications("ask", answer),
    });

  it("explains first, schedules nothing before the answer, and everything after it", async () => {
    const app = openAsking("granted");
    await screen.findByRole("dialog", { name: "Do you want a reminder before a bill is due?" });
    expect(app.notifications.scheduled()).toEqual([]);
    await app.user.click(screen.getByRole("button", { name: "Turn on reminders" }));
    await waitFor(() => expect(titles(app).length).toBeGreaterThan(0));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("comes with the first bill and not before, and is not covered by another message", async () => {
    const db = openDb(`test-${newId()}`);
    await createLocalRepositories(db).households.create({ name: "Cruz household", displayName: "Ana" });
    const app = openAppWith(createMemoryHistory({ initialEntries: ["/", "/bills/new"] }), {
      db,
      notifications: createMockNotifications("ask"),
    });
    await screen.findByRole("radio", { name: "Internet" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await addInternet(app);
    await screen.findByRole("dialog", { name: /^Do you want a reminder/ });
    await waitFor(() => expect(screen.queryByText("Bill saved")).toBeNull());
    await app.user.click(screen.getByRole("button", { name: "Turn on reminders" }));
    await waitFor(() => expect(about(app, "Village wifi")).toHaveLength(6));
    app.unmount();
    await db.delete();
  });

  it("asks once, whatever the answer is", async () => {
    const app = openAsking("denied");
    await app.user.click(await screen.findByRole("button", { name: "Not now" }));
    app.unmount();
    const again = openAsking("denied");
    await screen.findByRole("list", { name: "December" });
    comeBack();
    expect(screen.queryByRole("dialog")).toBeNull();
    // Turned on later, in the settings of the phone.
    again.notifications.setPermission("granted");
    comeBack();
    await waitFor(() => expect(titles(again).length).toBeGreaterThan(0));
  });

  it("does not ask in a browser", async () => {
    openAppWith(createMemoryHistory({ initialEntries: ["/bills"] }), {
      notifications: createMockNotifications("none"),
    });
    await screen.findByRole("list", { name: "December" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
