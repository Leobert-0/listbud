import "fake-indexeddb/auto";
import { type ListBudDb, loadSampleHousehold, openDb } from "@listbud/data";
import { err, newId, ok } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import type { ConnectionState } from "@listbud/sync";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { createFakeCloud } from "./fakeCloud";
import { openAppWith, openLocalApp } from "./openApp";

let db: ListBudDb;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {}, rowsShown: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: {} });
  await initI18n("en");
  db = openDb(`test-${newId()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});
const fill = () => loadSampleHousehold(db, { seed: 1, today: "2026-12-25" });

function open(state: ConnectionState, ...paths: string[]) {
  const cloud = createFakeCloud(state);
  return { cloud, ...openAppWith(createMemoryHistory({ initialEntries: paths }), { db, cloud }) };
}
type App = ReturnType<typeof open>;

async function enter({ user }: App, button: string) {
  await user.type(await screen.findByLabelText("Email"), "ana@example.com");
  await user.type(screen.getByLabelText("Password"), "long-enough");
  await user.click(screen.getByRole("button", { name: button }));
}
const refused = (key: "wrong" | "notConfirmed") =>
  err({ code: "not-signed-in", messageKey: `errors:account.${key}`, context: "[test]" });

describe("signing in", () => {
  it("says what is wrong and keeps what was typed", async () => {
    const app = open({ kind: "empty" }, "/sign-in");
    app.cloud.account.signIn.mockResolvedValueOnce(refused("wrong"));
    await enter(app, "Sign in");
    await screen.findByText(/^The email or the password is not right/);
    expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe("ana@example.com");
    await app.user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(app.path()).toBe("/welcome/household"));
  });

  it("asks for the code of a new account, also when the person comes back later", async () => {
    const app = open({ kind: "empty" }, "/sign-in");
    app.cloud.account.signIn.mockResolvedValueOnce(refused("notConfirmed"));
    await enter(app, "Sign in");
    await screen.findByText(/^We sent a code to ana@example.com/);
    expect(app.cloud.account.sendConfirmCode).toHaveBeenCalledExactlyOnceWith("ana@example.com");
    await app.user.type(screen.getByLabelText("Code from the email"), "12345");
    await app.user.click(screen.getByRole("button", { name: "Confirm email" }));
    await screen.findByText("Enter the 6 numbers from the email");
    await app.user.type(screen.getByLabelText("Code from the email"), " 6");
    await app.user.click(screen.getByRole("button", { name: "Confirm email" }));
    await waitFor(() => expect(app.path()).toBe("/welcome/household"));
    expect(app.cloud.account.confirm).toHaveBeenCalledWith({ email: "ana@example.com", code: "123456" });
  });

  it("sets a new password with a code", async () => {
    const app = open({ kind: "empty" }, "/sign-in?form=reset");
    await app.user.type(await screen.findByLabelText("Email"), "ana@example.com");
    await app.user.click(screen.getByRole("button", { name: "Send me a code" }));
    await app.user.type(await screen.findByLabelText("Code from the email"), "123 456");
    await app.user.type(screen.getByLabelText("New password"), "another-one");
    await app.user.click(screen.getByRole("button", { name: "Save password" }));
    await waitFor(() => expect(app.path()).toBe("/welcome/household"));
    const input = { email: "ana@example.com", code: "123456", password: "another-one" };
    expect(app.cloud.account.setNewPassword).toHaveBeenCalledWith(input);
  });

  it("puts a household that is made afterwards online", async () => {
    const app = open({ kind: "empty" }, "/sign-in");
    await enter(app, "Sign in");
    await app.user.click(await screen.findByRole("button", { name: /^Create a household/ }));
    await app.user.type(await screen.findByLabelText("Household name"), "Cruz household");
    await app.user.type(screen.getByLabelText("Your name"), "Ana");
    await app.user.click(screen.getByRole("button", { name: "Create household" }));
    await screen.findByRole("heading", { name: "Cruz household" });
    expect(app.cloud.connection.putOnline).toHaveBeenCalledOnce();
  });
});

describe("the records on this device", () => {
  beforeEach(fill);
  const two = { kind: "two", mine: "Reyes household", theirs: "Santos", canAdd: true } as const;

  it("go online when the person says so", async () => {
    const app = open({ kind: "only-here", mine: "Reyes household" }, "/sign-in");
    await enter(app, "Sign in");
    await screen.findByRole("heading", { name: "Put Reyes household online" });
    expect(app.cloud.connection.putOnline).not.toHaveBeenCalled();
    await app.user.click(screen.getByRole("button", { name: "Put online" }));
    await screen.findByRole("heading", { name: "Reyes household" });
    expect(app.path()).toBe("/");
    expect(app.cloud.connection.putOnline).toHaveBeenCalledOnce();
  });

  it("are added to the other household only after a second question", async () => {
    const app = open(two, "/sign-in/records");
    await app.user.click(await screen.findByRole("button", { name: /^Add them to Santos/ }));
    const dialog = within(await screen.findByRole("dialog"));
    dialog.getByText(/^Everyone in Santos will see them/);
    expect(app.cloud.connection.addRecords).not.toHaveBeenCalled();
    await app.user.click(dialog.getByRole("button", { name: "Add my records" }));
    await waitFor(() => expect(app.path()).toBe("/"));
    expect(app.cloud.connection.addRecords).toHaveBeenCalledOnce();
  });

  it("leave this device only after a backup was made and the person said that it is safe", async () => {
    const app = open(two, "/sign-in/records");
    const saved = vi.spyOn(app.share, "file");
    saved.mockResolvedValueOnce(err({ code: "unknown", messageKey: "errors:share.failed", context: "[test]" }));
    const choice = await screen.findByRole("button", { name: /^Keep them in a backup file/ });
    await app.user.click(choice);
    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog")).toBeNull();

    await app.user.click(choice);
    const dialog = within(await screen.findByRole("dialog", { name: "Is the file in a safe place?" }));
    expect(app.cloud.connection.leaveRecords).not.toHaveBeenCalled();
    await app.user.click(dialog.getByRole("button", { name: "Open Santos" }));
    await waitFor(() => expect(app.path()).toBe("/"));
    expect(app.cloud.connection.leaveRecords).toHaveBeenCalledOnce();
  });

  it("cannot be added by a viewer", async () => {
    open({ ...two, canAdd: false }, "/sign-in/records");
    await screen.findByRole("button", { name: /^Keep them in a backup file/ });
    expect(screen.queryByRole("button", { name: /^Add them/ })).toBeNull();
  });

  it("stay when the account is not in their household", async () => {
    const app = open({ kind: "not-yours", mine: "Reyes household" }, "/sign-in/records");
    await screen.findByRole("heading", { name: "This account is not in Reyes household" });
    await app.user.click(screen.getByRole("link", { name: "Not now" }));
    await screen.findByRole("heading", { name: "Reyes household" });
    expect(await db.bills.count()).toBeGreaterThan(0);
  });

  it("can be tried again without a connection", async () => {
    const app = open({ kind: "ready" }, "/sign-in/records");
    app.cloud.connection.check.mockReset();
    app.cloud.connection.check
      .mockResolvedValueOnce(err({ code: "offline", messageKey: "errors:network.offline", context: "[test]" }))
      .mockResolvedValue(ok({ kind: "ready" }));
    await screen.findByText(/^There is no connection/);
    await app.user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(app.path()).toBe("/"));
  });
});

describe("syncing", () => {
  it("runs while somebody is signed in, and at once when the app or the connection comes back", async () => {
    const cloud = createFakeCloud();
    const app = openAppWith(createMemoryHistory({ initialEntries: ["/settings"] }), { cloud });
    await screen.findByRole("heading", { name: "Settings" });
    expect(cloud.sync.start).not.toHaveBeenCalled();
    act(() => useSession.getState().setAccount({ userId: "account", email: "ana@example.com" }));
    expect(cloud.sync.start).toHaveBeenCalledTimes(1);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(cloud.sync.now).toHaveBeenCalledTimes(1);
    act(() => app.network.set({ connected: false, connection: "none" }));
    act(() => app.network.set({ connected: true, connection: "wifi" }));
    expect(cloud.sync.now).toHaveBeenCalledTimes(2);
    act(() => useSession.getState().setAccount(null));
    expect(cloud.sync.stop).toHaveBeenCalledTimes(1);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(cloud.sync.now).toHaveBeenCalledTimes(2);
  });
});

describe("Settings", () => {
  beforeEach(fill);

  it("shows who is signed in, and signs out after a question", async () => {
    await db.households.toCollection().modify({ createdBy: null }); // never online
    const app = open({ kind: "ready" }, "/settings");
    await screen.findByRole("button", { name: "Sign in" });
    act(() => useSession.setState({ account: { userId: "account", email: "ana@example.com" } }));
    screen.getByText("Signed in as ana@example.com");
    screen.getByRole("button", { name: "Put this household online" });
    await app.user.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = within(await screen.findByRole("dialog"));
    dialog.getByText(/^Your records stay on this device/);
    await app.user.click(dialog.getByRole("button", { name: "Sign out" }));
    await screen.findByRole("button", { name: "Sign in" });
  });

  it("does not offer an account in a build without a project", async () => {
    openLocalApp(db, "/settings");
    await screen.findByRole("button", { name: "Export" });
    expect(screen.queryByText("Account")).toBeNull();
  });
});

it("knows the person by their account, and not by their role", async () => {
  await fill();
  const [viewer] = (await db.members.toArray()).filter(({ role }) => role === "viewer");
  await db.syncState.put({ key: "currentUserId", value: viewer?.userId ?? "" });
  openLocalApp(db, "/");
  await screen.findByRole("link", { name: `Settings, ${viewer?.displayName}` });
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
});
