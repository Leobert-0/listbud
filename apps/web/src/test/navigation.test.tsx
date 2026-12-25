import { initI18n } from "@listbud/i18n";
import { createBrowserHistory, type RouterHistory } from "@tanstack/react-router";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner" });
  usePreferences.setState({ started: true });
  await initI18n("en");
});

describe("Android back", () => {
  it("closes an open sheet and stays on the screen", async () => {
    const { user, pressBack, path, system } = openApp("/");
    await user.click(await screen.findByRole("button", { name: "Add" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    await pressBack();
    // vaul adds a closing animation, and jsdom never finishes one, so the closed sheet stays in the page.
    await waitFor(() => expect(screen.getByRole("dialog").dataset.state).toBe("closed"));
    expect(path()).toBe("/");
    expect(system.timesLeft()).toBe(0);
  });

  it("goes back one screen, and leaves the app from Home", async () => {
    const { pressBack, path, system } = openApp("/", "/settings");
    await screen.findByRole("heading", { name: "Settings" });
    await pressBack();
    await waitFor(() => expect(path()).toBe("/"));
    expect(system.timesLeft()).toBe(0);
    await pressBack();
    expect(system.timesLeft()).toBe(1);
  });

  it("goes Home from a screen with nothing behind it", async () => {
    const { pressBack, path, system } = openApp("/settings");
    await screen.findByRole("heading", { name: "Settings" });
    await pressBack();
    await waitFor(() => expect(path()).toBe("/"));
    expect(system.timesLeft()).toBe(0);
  });
});

describe("a form with unsaved changes", () => {
  let history: RouterHistory;

  /** The history in memory never asks a blocker on the way back, so these use the browser's, as the app does. */
  async function openForm() {
    window.history.replaceState(null, "", "/settings");
    history = createBrowserHistory();
    const app = openAppWith(history);
    await app.user.click(await screen.findByRole("link", { name: "Shells" }));
    await app.user.type(await screen.findByLabelText("Name"), "Meralco");
    return app;
  }

  afterEach(() => history.destroy());

  it("asks first, keeps what was typed, and leaves when told to", async () => {
    const { user, pressBack, path } = await openForm();
    await pressBack();
    await user.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(path()).toBe("/dev/shell/form");
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Meralco");

    await pressBack();
    await user.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() => expect(path()).toBe("/settings"));
  });

  it("treats back on the question as keep editing", async () => {
    const { pressBack, path } = await openForm();
    await pressBack();
    await screen.findByRole("dialog");
    await pressBack();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(path()).toBe("/dev/shell/form");
  });
});

describe("a viewer", () => {
  it.each(["/bills/new", "/expenses/new", "/capture"])("is sent Home from %s", async (route) => {
    useSession.setState({ sampleRole: "viewer" });
    const { path } = openApp(route);
    await screen.findByRole("navigation", { name: "Main" });
    expect(path()).toBe("/");
  });

  it("has no Add button", async () => {
    useSession.setState({ sampleRole: "viewer" });
    openApp("/bills");
    await screen.findByRole("link", { name: /^Settings, / });
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
  });
});

describe("the Add button", () => {
  it("opens the bill form from Bills", async () => {
    const { user, path } = openApp("/bills");
    await user.click(await screen.findByRole("button", { name: "Add" }));
    await waitFor(() => expect(path()).toBe("/bills/new"));
  });

  it("hides while the keyboard is open", async () => {
    const { system } = openApp("/bills");
    await screen.findByRole("button", { name: "Add" });
    act(() => system.setKeyboard(true));
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
    act(() => system.setKeyboard(false));
    expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
  });
});
