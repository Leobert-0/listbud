import { initI18n } from "@listbud/i18n";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadPreferences, usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openAppWith } from "./openApp";

const root = document.documentElement;
const STORED = "CapacitorStorage.listbud-preferences";

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", largeText: false, reduceMotion: false, detailsOpen: {} });
  await initI18n("en");
});

describe("reading settings", () => {
  it("shows photo sync but no online Ask control in version 1", async () => {
    useSession.setState({ account: { userId: "sample", email: "ana@example.com" } });
    openApp("/settings");
    await screen.findByRole("switch", { name: /Wi-Fi/ });
    expect(screen.queryByRole("switch", { name: /Ask/ })).toBeNull();
  });

  it("work at once on every screen, and are still there after a restart", async () => {
    const { user, unmount } = openApp("/settings");
    await user.click(await screen.findByRole("switch", { name: "Larger text" }));
    await user.click(screen.getByRole("switch", { name: /^Reduce motion/ }));
    expect([root.dataset.textScale, root.dataset.reducedMotion]).toEqual(["large", "true"]);
    unmount();

    // A restart: the defaults are in memory, and the phone still has what was saved.
    const saved = localStorage.getItem(STORED) ?? "";
    usePreferences.setState({ largeText: false, reduceMotion: false });
    localStorage.setItem(STORED, saved);
    await loadPreferences();
    openApp("/bills");
    expect([root.dataset.textScale, root.dataset.reducedMotion]).toEqual(["large", "true"]);
  });

  it("are on the welcome screen too", async () => {
    usePreferences.setState({ started: false });
    const { user } = openApp("/welcome");
    await user.click(await screen.findByRole("switch", { name: "Larger text" }));
    expect(root.dataset.textScale).toBe("large");
    await user.click(screen.getByRole("switch", { name: "Larger text" }));
    expect(root.dataset.textScale).toBeUndefined();
  });
});

describe("the privacy notice", () => {
  it("opens from Settings, which also says the version", async () => {
    const { user, path } = openApp("/settings");
    await screen.findByText("ListBud 1.0.0");
    await user.click(screen.getByRole("button", { name: "Privacy" }));
    await waitFor(() => expect(path()).toBe("/privacy"));
    await screen.findByRole("heading", { name: "Your rights" });
  });

  it("can be read before there is a household", async () => {
    usePreferences.setState({ started: false });
    const { user, path } = openApp("/sign-in");
    await user.click(await screen.findByRole("link", { name: "How ListBud keeps your records" }));
    await waitFor(() => expect(path()).toBe("/welcome/privacy"));
    await screen.findByRole("heading", { name: "With an account" });
    await screen.findByText(/Ask answers questions on this device/);
  });
});

describe("categories", () => {
  /** jsdom never ends the closing animation of a sheet, so the page stays hidden behind it. */
  const page = () => within(screen.getByRole("main", { hidden: true }));
  const list = (name: string) => within(page().getByRole("list", { name, hidden: true }));
  const open = async () => {
    const app = openApp("/settings", "/categories");
    await screen.findByRole("list", { name: "Expenses" });
    return app;
  };
  const sheet = async () => within(await screen.findByRole("dialog"));

  it("hides one, which then is not in the form", async () => {
    const history = createMemoryHistory({ initialEntries: ["/expenses/new"] });
    const { user } = openAppWith(history);
    await screen.findByRole("radio", { name: "Groceries" });
    act(() => history.push("/categories"));
    await user.click(await screen.findByRole("switch", { name: "Show Groceries" }));
    act(() => history.push("/expenses/new"));
    await screen.findByRole("radio", { name: "Eating out" });
    await waitFor(() => expect(screen.queryByRole("radio", { name: "Groceries" })).toBeNull());
  });

  it("shows a hidden one as hidden, also when two are changed quickly", async () => {
    const { user } = await open();
    await user.click(screen.getByRole("switch", { name: "Show Groceries" }));
    await user.click(screen.getByRole("switch", { name: "Show Eating out" }));
    await user.click(screen.getByRole("switch", { name: "Show Groceries" }));
    await waitFor(() => expect(list("Expenses").getAllByText("Hidden")).toHaveLength(1));
    // Long enough for every answer to arrive.
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(list("Expenses").getAllByText("Hidden")).toHaveLength(1);
    expect(screen.getByRole("switch", { name: "Show Groceries" }).getAttribute("aria-checked")).toBe("true");
  });

  it("does not let the last one go", async () => {
    const { user } = await open();
    const switches = list("Expenses").getAllByRole("switch");
    for (const one of switches.slice(1)) await user.click(one);
    await list("Expenses").findByText("At least one has to stay on.");
    expect((switches[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it("renames a built-in one, and gives the first name back", async () => {
    const { user } = await open();
    await user.click(screen.getByRole("button", { name: "Edit Groceries" }));
    let form = await sheet();
    await user.clear(form.getByLabelText("Name"));
    await user.click(form.getByRole("button", { name: "Save category" }));
    await form.findByText("Enter a name");
    await user.type(form.getByLabelText("Name"), "Palengke");
    await user.click(form.getByRole("button", { name: "Save category" }));
    await user.click(await list("Expenses").findByRole("button", { name: "Edit Palengke", hidden: true }));
    form = await sheet();
    await user.click(await form.findByRole("button", { name: 'Use the first name, "Groceries"' }));
    await list("Expenses").findByRole("button", { name: "Edit Groceries", hidden: true });
  });

  it("adds one for bills", async () => {
    const { user } = await open();
    await user.click(screen.getByRole("button", { name: "Add a category" }));
    const form = await sheet();
    await user.type(form.getByLabelText("Name"), "Village dues");
    await user.click(form.getByRole("radio", { name: "Bills" }));
    await user.click(form.getByRole("radio", { name: "Rent or housing" }));
    await user.click(form.getByRole("button", { name: "Save category" }));
    await list("Bills").findByRole("button", { name: "Edit Village dues", hidden: true });
  });

  it("is not there for a viewer", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { path, unmount } = openApp("/categories");
    await waitFor(() => expect(path()).toBe("/"));
    unmount();
    openApp("/settings");
    await screen.findByRole("switch", { name: "Larger text" });
    expect(screen.queryByRole("button", { name: "Categories" })).toBeNull();
  });
});
