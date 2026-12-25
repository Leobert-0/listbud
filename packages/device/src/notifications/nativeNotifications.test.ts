import { LocalNotifications } from "@capacitor/local-notifications";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nativeNotifications } from "./nativeNotifications";

vi.mock("@capacitor/local-notifications", () => ({
  LocalNotifications: {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getPending: vi.fn(async () => ({ notifications: [] })),
    cancel: vi.fn(async () => undefined),
    schedule: vi.fn(async () => ({ notifications: [] })),
  },
}));

const reminder = { id: 7, title: "Title", body: "Body", fireAt: new Date(0), billPeriodId: "bill_2026-12-28" };

beforeEach(() => vi.clearAllMocks());

describe("replaceScheduled", () => {
  it("cancels what was scheduled before it schedules again", async () => {
    vi.mocked(LocalNotifications.getPending).mockResolvedValue({ notifications: [{ id: 3, title: "", body: "" }] });
    expect(await nativeNotifications.replaceScheduled([reminder])).toEqual({ ok: true, data: undefined });
    expect(LocalNotifications.cancel).toHaveBeenCalledWith({ notifications: [{ id: 3 }] });
    const cancelled = vi.mocked(LocalNotifications.cancel).mock.invocationCallOrder[0]!;
    expect(cancelled).toBeLessThan(vi.mocked(LocalNotifications.schedule).mock.invocationCallOrder[0]!);
  });

  it("never asks for an exact alarm, which would open Android's settings", async () => {
    await nativeNotifications.replaceScheduled([reminder]);
    const { notifications } = vi.mocked(LocalNotifications.schedule).mock.calls[0]![0];
    expect(notifications.every(({ isExactNotification }) => isExactNotification === false)).toBe(true);
  });

  it("only cancels when nothing is planned", async () => {
    await nativeNotifications.replaceScheduled([]);
    expect(LocalNotifications.schedule).not.toHaveBeenCalled();
  });

  it("returns an error instead of throwing", async () => {
    vi.mocked(LocalNotifications.schedule).mockRejectedValueOnce(new Error("OS-PLUG-LNOT-0005"));
    const result = await nativeNotifications.replaceScheduled([reminder]);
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
