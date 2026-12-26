import "fake-indexeddb/auto";
import { createDeviceHousehold, createLocalRepositories, type ListBudDb, openDb } from "@listbud/data";
import { createMockNotifications } from "@listbud/device";
import { err, type Member, newId, ok } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { createFakeCloud } from "./fakeCloud";
import { openAppWith } from "./openApp";

let db: ListBudDb;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: { userId: "ana", email: "ana@example.com" }, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", askedForReminders: true });
  await initI18n("en");
  db = openDb(`household-${newId()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});

/** The household as it is after a sync. The first person uses this device. */
async function fill(people: Partial<Member>[] = [{ displayName: "Ana" }, { displayName: "Ben", role: "member" }]) {
  const records = createLocalRepositories(db);
  const made = await records.households.create({ name: "Reyes", displayName: "Ana" });
  if (!made.ok) throw new Error("no household");
  const members = people.map((person) => ({
    householdId: made.data.id,
    userId: person.displayName?.toLowerCase() ?? "",
    displayName: "",
    role: "owner" as const,
    joinedAt: "2026-12-01T00:00:00.000Z",
    ...person,
  }));
  await createDeviceHousehold(db).keep({ household: { ...made.data, createdBy: "ana" }, members }, "ana");
  return records;
}
function open(cloud = createFakeCloud(), notifications = createMockNotifications()) {
  const history = createMemoryHistory({ initialEntries: ["/household"] });
  return { cloud, ...openAppWith(history, { db, cloud, notifications }) };
}
/** What the real one does on this device. */
const clear = async () => {
  await createDeviceHousehold(db).clear();
  return ok({ kind: "empty" } as const);
};
const people = async () =>
  within(await screen.findByRole("list", { name: "Members" }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

describe("the people of a household", () => {
  it("are listed with their role, and an owner changes the others", async () => {
    await fill();
    const { cloud, user } = open();
    expect(await people()).toEqual(["AAna (you)Owner", "BBenMember"]);
    expect(screen.queryByRole("button", { name: "Change Ana" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Change Ben" }));
    await user.click(await screen.findByRole("menuitem", { name: "Make a viewer" }));
    expect(cloud.members.setRole).toHaveBeenCalledExactlyOnceWith("ben", "viewer");
    await screen.findByText("Ben is a viewer now");
  });

  it("are removed only after a question, and the reason shows when it does not work", async () => {
    await fill();
    const { cloud, user } = open();
    const offline = { code: "offline", messageKey: "errors:network.offline", context: "test" } as const;
    cloud.members.remove.mockResolvedValueOnce(err(offline));
    const remove = async () => {
      await user.click(await screen.findByRole("button", { name: "Change Ben" }));
      await user.click(await screen.findByRole("menuitem", { name: "Remove from the household" }));
      const dialog = await screen.findByRole("alertdialog", { name: "Remove Ben?" });
      return within(dialog);
    };
    await user.click((await remove()).getByRole("button", { name: "Cancel" }));
    expect(cloud.members.remove).not.toHaveBeenCalled();
    await user.click((await remove()).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.queryByText("Ben was removed")).toBeNull();
    await user.click((await remove()).getByRole("button", { name: "Remove" }));
    await screen.findByText("Ben was removed");
    expect(cloud.members.remove).toHaveBeenLastCalledWith("ben");
  });

  it.each(["member", "viewer"] as const)("are only shown to a %s", async (role) => {
    await fill([{ displayName: "Ana", role }, { displayName: "Ben" }]);
    open();
    await people();
    expect(screen.queryByRole("button", { name: /^Change/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Invite someone" })).toBeNull();
    screen.getByRole("button", { name: "Leave" });
  });
});

describe("inviting", () => {
  it("shows a code to copy or to share", async () => {
    await fill([{ displayName: "Ana" }]);
    const { user, share } = open();
    await screen.findByText("Only you can see these records. Invite someone to share them.");
    await user.click(screen.getByRole("button", { name: "Invite someone" }));
    await screen.findByText("K7M2P 9X4QR");
    screen.getByText("Works once, until Jan 1, 2027");
    await user.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByText("Code copied");
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(share.texts()[0]).toBe("K7M2P 9X4QR");
    expect(share.texts()[1]).toContain("Join Reyes on ListBud.");
    expect(share.texts()[1]).toContain("K7M2P 9X4QR");
  });

  it("takes the code away when it is used", async () => {
    await fill([{ displayName: "Ana" }]);
    const { user, queryClient } = open();
    await user.click(await screen.findByRole("button", { name: "Invite someone" }));
    await screen.findByText("K7M2P 9X4QR");
    const [ana] = await db.members.toArray();
    if (!ana) throw new Error("no member");
    await db.members.add({ ...ana, userId: "ben", displayName: "Ben", role: "member" });
    await act(() => queryClient.invalidateQueries());
    await screen.findByRole("button", { name: "Change Ben" });
    expect(screen.queryByText("K7M2P 9X4QR")).toBeNull();
    screen.getByRole("button", { name: "Invite someone" });
  });

  it("first needs an account", async () => {
    useSession.setState({ account: null });
    await fill([{ displayName: "Ana" }]);
    open();
    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link.getAttribute("href")).toBe("/sign-in");
    expect(screen.queryByRole("button", { name: "Invite someone" })).toBeNull();
  });
});

describe("going away", () => {
  it("is not possible for the only owner", async () => {
    await fill();
    open();
    await screen.findByText("A household needs an owner. Make someone else an owner first.");
    expect(screen.queryByRole("button", { name: "Leave" })).toBeNull();
  });

  it("asks first, and says what was not sent yet", async () => {
    await fill([{ displayName: "Ana", role: "member" }, { displayName: "Ben" }]);
    const { cloud, user, path } = open(createFakeCloud(undefined, { progress: { records: 2, photos: 1 } }));
    await user.click(await screen.findByRole("button", { name: "Leave" }));
    const dialog = within(await screen.findByRole("alertdialog", { name: "Leave Reyes?" }));
    dialog.getByText(/^3 changes or photos were not sent yet/);
    const offline = { code: "offline", messageKey: "errors:network.offline", context: "test" } as const;
    cloud.members.leave.mockResolvedValueOnce(err(offline)).mockImplementation(clear);
    await user.click(dialog.getByRole("button", { name: "Leave" }));
    await dialog.findByRole("alert");
    expect(path()).toBe("/household");
    await user.click(dialog.getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(path()).toBe("/welcome/household"));
  });

  it("is said to a person who was removed. Then the records, the photos and the reminders are gone", async () => {
    const records = await fill([{ displayName: "Ana", role: "member" }, { displayName: "Ben" }]);
    await records.bills.save(
      {
        name: "Water",
        provider: null,
        categoryId: "water",
        defaultAmountCentavos: 500_00,
        recurrence: { frequency: "monthly", firstDueOn: "2026-12-30", lastDueOn: null },
        reminderDays: [1],
        accountLabel: null,
        notes: "",
      },
      "2026-12-25",
    );
    const cloud = createFakeCloud(undefined, { progress: { removed: true } });
    cloud.members.acceptRemoval.mockImplementation(clear);
    const notifications = createMockNotifications();
    const { user, path } = open(cloud, notifications);
    const dialog = within(await screen.findByRole("alertdialog", { name: "You are not in Reyes any more" }));
    await waitFor(() => expect(notifications.scheduled().length).toBeGreaterThan(0));
    await user.keyboard("{Escape}");
    expect(cloud.members.acceptRemoval).not.toHaveBeenCalled();
    await user.click(dialog.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(path()).toBe("/welcome/household"));
    await waitFor(() => expect(notifications.scheduled()).toEqual([]));
  });
});
