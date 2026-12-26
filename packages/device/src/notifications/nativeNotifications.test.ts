import { registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nativeNotifications } from "./nativeNotifications";

vi.mock("@capacitor/core", () => {
  const settings = { open: vi.fn(async () => undefined) };
  return { registerPlugin: vi.fn(() => settings) };
});
vi.mock("@capacitor/local-notifications", () => ({
  LocalNotifications: {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getPending: vi.fn(async () => ({ notifications: [] })),
    cancel: vi.fn(async () => undefined),
    schedule: vi.fn(async () => ({ notifications: [] })),
    createChannel: vi.fn(async () => undefined),
    getAll: vi.fn(),
    removeDeliveredNotificationsById: vi.fn(async () => undefined),
    addListener: vi.fn(async () => ({ remove: vi.fn() })),
  },
}));

const reminder = {
  id: 7,
  title: "Title",
  body: "Body",
  fireAt: new Date(0),
  billPeriodId: "bill_2026-12-28",
  daysBefore: 1,
};

beforeEach(() => vi.clearAllMocks());

describe("replaceScheduled", () => {
  it("cancels what was scheduled before it schedules again", async () => {
    vi.mocked(LocalNotifications.getPending).mockResolvedValue({ notifications: [{ id: 3, title: "", body: "" }] });
    expect(await nativeNotifications.replaceScheduled([reminder], "Reminders")).toEqual({ ok: true, data: undefined });
    expect(LocalNotifications.cancel).toHaveBeenCalledWith({ notifications: [{ id: 3 }] });
    const cancelled = vi.mocked(LocalNotifications.cancel).mock.invocationCallOrder[0]!;
    expect(cancelled).toBeLessThan(vi.mocked(LocalNotifications.schedule).mock.invocationCallOrder[0]!);
  });

  it("never asks for an exact alarm, which would open Android's settings", async () => {
    await nativeNotifications.replaceScheduled([reminder], "Reminders");
    const { notifications } = vi.mocked(LocalNotifications.schedule).mock.calls[0]![0];
    expect(notifications.every(({ isExactNotification }) => isExactNotification === false)).toBe(true);
  });

  it("uses a channel with a name that a person understands, and keeps what a tap needs", async () => {
    await nativeNotifications.replaceScheduled([reminder], "Mga paalala");
    expect(vi.mocked(LocalNotifications.createChannel).mock.calls[0]![0]).toMatchObject({
      id: "reminders",
      name: "Mga paalala",
    });
    expect(vi.mocked(LocalNotifications.schedule).mock.calls[0]![0].notifications[0]).toMatchObject({
      channelId: "reminders",
      extra: { billPeriodId: "bill_2026-12-28", daysBefore: 1 },
    });
  });

  it("only cancels when nothing is planned", async () => {
    await nativeNotifications.replaceScheduled([], "Reminders");
    expect(LocalNotifications.schedule).not.toHaveBeenCalled();
  });

  it("returns an error instead of throwing", async () => {
    vi.mocked(LocalNotifications.schedule).mockRejectedValueOnce(new Error("OS-PLUG-LNOT-0005"));
    const result = await nativeNotifications.replaceScheduled([reminder], "Reminders");
    expect(!result.ok && result.error.code).toBe("device-unavailable");
  });
});

describe("canNotify", () => {
  it("asks only when permission is not granted yet", async () => {
    vi.mocked(LocalNotifications.checkPermissions).mockResolvedValueOnce({ display: "granted" });
    expect(await nativeNotifications.canNotify()).toEqual({ ok: true, data: true });
    expect(LocalNotifications.requestPermissions).not.toHaveBeenCalled();
  });
  it("reports a refusal", async () => {
    vi.mocked(LocalNotifications.checkPermissions).mockResolvedValueOnce({ display: "prompt" });
    vi.mocked(LocalNotifications.requestPermissions).mockResolvedValueOnce({ display: "denied" });
    expect(await nativeNotifications.canNotify()).toEqual({ ok: true, data: false });
  });
});

describe("permission", () => {
  it.each([
    ["granted", "granted"],
    ["denied", "denied"],
    ["prompt", "ask"],
    ["prompt-with-rationale", "ask"],
  ] as const)("reads %s as %s, and never asks", async (display, expected) => {
    vi.mocked(LocalNotifications.checkPermissions).mockResolvedValueOnce({ display });
    expect(await nativeNotifications.permission()).toEqual({ ok: true, data: expected });
    expect(LocalNotifications.requestPermissions).not.toHaveBeenCalled();
  });
});

describe("clearShown", () => {
  const shown = (id: number, extra?: unknown) => ({ id, title: "", body: "", extra });
  it("takes away what is about a paid bill, and nothing else", async () => {
    vi.mocked(LocalNotifications.getAll).mockResolvedValueOnce({
      notifications: [
        shown(1, { billPeriodId: "paid", daysBefore: 1 }),
        shown(2, { billPeriodId: "unpaid", daysBefore: 1 }),
        shown(3, { billPeriodId: null, daysBefore: 1 }),
        shown(4),
      ],
    });
    await nativeNotifications.clearShown(new Set(["unpaid"]));
    expect(LocalNotifications.removeDeliveredNotificationsById).toHaveBeenCalledExactlyOnceWith({ ids: [1] });
  });
});

describe("onOpened", () => {
  it("passes on our own notifications only", () => {
    const listener = vi.fn();
    nativeNotifications.onOpened(listener);
    const tap = vi.mocked(LocalNotifications.addListener).mock.calls[0]![1] as (action: unknown) => void;
    tap({ notification: { extra: { billPeriodId: "bill_2026-12-28", daysBefore: 3 } } });
    tap({ notification: { extra: { billPeriodId: null, daysBefore: 0 } } });
    tap({ notification: {} });
    tap({ notification: { extra: { billPeriodId: 7 } } });
    expect(listener.mock.calls).toEqual([
      [{ billPeriodId: "bill_2026-12-28", daysBefore: 3 }],
      [{ billPeriodId: null, daysBefore: 0 }],
    ]);
  });
});

describe("openSettings", () => {
  it("opens the page of Android, and says so when that fails", async () => {
    const settings = registerPlugin<{ open(): Promise<void> }>("NotificationSettings");
    expect(await nativeNotifications.openSettings()).toEqual({ ok: true, data: undefined });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(settings.open).mockRejectedValueOnce(new Error("no such page"));
    expect(await nativeNotifications.openSettings()).toMatchObject({ ok: false });
  });
});
