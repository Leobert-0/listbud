import "fake-indexeddb/auto";
import { type Change, createLocalRepositories, type ListBudDb, openDb, type SyncProgress } from "@listbud/data";
import { type AppError, type Expense, newId } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import type { SyncState } from "@listbud/sync";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { createFakeCloud } from "./fakeCloud";
import { openAppWith } from "./openApp";

const LAST = "2026-12-25T01:15:00.000Z"; // 9:15 in the morning in Manila
let db: ListBudDb;
let rice: Expense;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: { userId: "account", email: "ana@example.com" }, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", uploadOnWifiOnly: false });
  await initI18n("en");
  db = openDb(`sync-${newId()}`);
  const records = createLocalRepositories(db);
  const made = await records.households.create({ name: "Reyes", displayName: "Ana" });
  if (!made.ok) throw new Error("no household");
  await db.households.update(made.data.id, { createdBy: "account" });
  const [member] = await db.members.toArray();
  const saved = await records.expenses.save({
    amountCentavos: 200_00,
    categoryId: "groceries",
    spentOn: "2026-12-24",
    merchant: "Suki store",
    method: "cash",
    paidBy: member?.userId ?? "",
    note: "",
  });
  if (!saved.ok) throw new Error("no expense");
  rice = saved.data;
});
afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});

const addConflict = (mine: Partial<Expense>) =>
  db.conflicts.add({
    id: "conflict",
    entity: "expenses",
    entityId: rice.id,
    mine: { ...rice, ...mine },
    theirs: rice,
    createdAt: LAST,
  });

function open(progress: Partial<SyncProgress> = {}, quiet?: SyncState, path = "/sync") {
  const cloud = createFakeCloud(undefined, { progress: { finishedAt: LAST, ...progress }, ...(quiet && { quiet }) });
  return { cloud, ...openAppWith(createMemoryHistory({ initialEntries: [path] }), { db, cloud }) };
}
const failedWith = (code: AppError["code"]): SyncState => ({
  running: false,
  finishedAt: null,
  error: { code, messageKey: "errors:network.failed", context: "[test]" },
});

describe("the state in words", () => {
  it("says that everything is saved, and when it was synced", async () => {
    const { cloud, user } = open();
    await screen.findByText("Everything is saved to your household");
    screen.getByText("Last time: Today, 9:15 AM");
    cloud.sync.now.mockClear();
    await user.click(screen.getByRole("button", { name: "Sync now" }));
    expect(cloud.sync.now).toHaveBeenCalledTimes(1);
  });

  it("counts what waits, and says that photos wait for Wi-Fi", async () => {
    usePreferences.setState({ uploadOnWifiOnly: true });
    open({ records: 3, photos: 1, finishedAt: null });
    await screen.findByText("3 changes waiting, 1 photo waiting");
    screen.getByText("Photos go on Wi-Fi");
    screen.getByText("Not synced yet");
  });

  it.each([
    ["a run is busy", { running: true, finishedAt: null, error: null }, "Sending and getting changes"],
    ["there is no connection", failedWith("offline"), "No connection. Your changes are sent when it is back."],
    ["a run failed", failedWith("unknown"), "The last try did not work. ListBud tries again by itself."],
  ])("says that %s", async (_, state, sentence) => {
    open({ records: 1 }, state);
    await screen.findByText(sentence);
    screen.getByText("1 change waiting");
  });

  it("asks to sign in first", async () => {
    useSession.setState({ account: null });
    open();
    expect((await screen.findByRole("link", { name: "Sign in" })).getAttribute("href")).toBe("/sign-in");
    expect(screen.queryByRole("button", { name: "Sync now" })).toBeNull();
  });
});

describe("what the server refused", () => {
  it("shows the reason, and tries again when asked", async () => {
    const entry = { ...(await db.outbox.toArray())[0], failures: 1, lastError: "errors:account.notAllowed" };
    const problem = { entry, entity: "expenses", record: rice } as Change;
    const { cloud, user } = open({ records: 1, problems: [problem] });
    const list = await screen.findByRole("list", { name: "Not accepted by the server" });
    within(list).getByText("Suki store");
    expect(within(list).getByRole("listitem").textContent).not.toContain("errors:");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(cloud.progress.tryAgain).toHaveBeenCalledTimes(1);
  });
});

describe("a record that two people changed", () => {
  it("shows both versions with only what is different", async () => {
    await addConflict({ amountCentavos: 350_00, note: "with eggs" });
    open();
    const table = await screen.findByRole("table", { name: "Suki store" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["In the household", "Yours"]);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Amount", "Note"]);
    const cells = within(table)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    expect(cells).toEqual(["₱200.00200 pesos", "₱350.00350 pesos", "Empty", "with eggs"]);
  });

  it("says when one of the two deleted it", async () => {
    await addConflict({ deletedAt: LAST });
    open();
    const table = await screen.findByRole("table", { name: "Suki store" });
    expect(
      within(table)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["Not deleted", "Deleted"]);
  });

  it.each([
    ["Keep this one", 200_00],
    ["Use mine", 350_00],
  ])("is settled with %s", async (button, amount) => {
    await addConflict({ amountCentavos: 350_00 });
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: button }));
    await waitFor(() => expect(screen.queryByRole("table")).toBeNull());
    expect((await db.expenses.get(rice.id))?.amountCentavos).toBe(amount);
    expect(await db.conflicts.count()).toBe(0);
  });

  it("is told on any screen when it is found, and Settings keeps saying it", async () => {
    const { user, queryClient } = open({}, undefined, "/settings");
    await screen.findByRole("button", { name: /^Sync/ });
    await waitFor(() => expect(queryClient.getQueryData(["conflicts"])).toEqual([]));
    await addConflict({ amountCentavos: 350_00 });
    await act(() => queryClient.invalidateQueries());
    await screen.findByText("Someone else changed this too. Both versions are kept.");
    screen.getByText("1 to compare");
    await user.click(screen.getByRole("button", { name: "Compare" }));
    await screen.findByRole("table", { name: "Suki store" });
  });
});
