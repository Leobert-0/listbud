import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeOf } from "@/layout/place";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";
import { installWidth, setWidth } from "./setWidth";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  usePreferences.setState({ ...usePreferences.getInitialState(), started: true, askedForReminders: true });
  await initI18n("en");
  installWidth();
  setWidth(1440);
  return () => {
    setWidth(390);
    vi.useRealTimers();
  };
});

const nav = () => screen.findByRole("navigation", { name: "Main" });

describe("the sidebar", () => {
  it("takes the place of the tab bar, and says where you are", async () => {
    const app = openApp("/");
    const sidebar = within(await nav());
    expect((await sidebar.findByRole("link", { name: "Home" })).getAttribute("aria-current")).toBe("page");
    await sidebar.findByRole("link", { name: /^Bills\s*1 overdue$/ });
    await app.user.click(sidebar.getByRole("link", { name: "Budgets" }));
    await screen.findByRole("heading", { level: 1, name: "Budgets" });
    expect(app.path()).toBe("/budgets");
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("marks the part of the app when a page below it is open", async () => {
    openApp("/settings", "/reminders");
    const settings = await within(await nav()).findByRole("link", { name: "Settings" });
    expect(settings.getAttribute("aria-current")).toBe("true");
    await screen.findByRole("heading", { level: 2, name: "Reminders" });
  });

  it("is not on a screen that needs all the space", async () => {
    usePreferences.setState({ started: false });
    openApp("/welcome");
    await screen.findByText("Start on this device");
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });
});

describe("the dashboard", () => {
  it("has the bills of the month as a table, and a row opens the bill beside the list", async () => {
    const app = openApp("/");
    const table = within(await screen.findByRole("table", { name: "Bills this month" }));
    expect(table.getAllByRole("columnheader").map(({ textContent }) => textContent)).toEqual([
      "Bill",
      "Due",
      "Amount",
      "Status",
    ]);
    await app.user.click(table.getByText("Electricity"));
    await screen.findByRole("heading", { level: 2, name: "Electricity" });
    expect(app.path()).toMatch(/^\/bills\//);
    screen.getByRole("heading", { level: 1, name: "Bills" });
  });
});

describe("the side panel", () => {
  it("leaves the list and its filter as they are, and closes", async () => {
    const app = openApp("/bills?status=paid");
    await app.user.click(
      within(await screen.findByRole("table", { name: "Bills" })).getAllByText("Rent")[0] as HTMLElement,
    );
    await screen.findByRole("heading", { level: 2, name: "Rent" });
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Paid" }).checked).toBe(true);
    await app.user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(app.path()).toBe("/bills"));
    expect(screen.queryByRole("heading", { level: 2, name: "Rent" })).toBeNull();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Paid" }).checked).toBe(true);
  });

  it("shows a new expense in the list beside it at once", async () => {
    const app = openApp("/expenses", "/expenses/new");
    await app.user.type(await screen.findByLabelText(/^Amount/), "321");
    await app.user.click(screen.getByRole("radio", { name: "Groceries" }));
    await app.user.type(screen.getByLabelText(/^Shop/), "Tindahan");
    await app.user.click(screen.getByRole("button", { name: "Save expense" }));
    await waitFor(() => expect(app.path()).toBe("/expenses"));
    await screen.findByText("Tindahan");
  });

  it("keeps a half-filled form when a tablet is turned", async () => {
    const app = openApp("/expenses", "/expenses/new");
    const shop = await screen.findByLabelText<HTMLInputElement>(/^Shop/);
    await app.user.type(shop, "Suki");
    setWidth(768);
    expect(screen.queryByRole("heading", { level: 1, name: "Expenses" })).toBeNull();
    expect(screen.getByLabelText(/^Shop/)).toBe(shop);
    setWidth(1440);
    expect(screen.getByLabelText(/^Shop/)).toBe(shop);
    expect(shop.value).toBe("Suki");
  });
});

describe("the Add button", () => {
  it("offers what can be added, and opens the form at once on Expenses", async () => {
    const app = openApp("/");
    await app.user.click(await screen.findByRole("button", { name: "Add" }));
    expect((await screen.findAllByRole("menuitem")).map(({ textContent }) => textContent)).toEqual([
      "Photo of a receipt",
      "Expense",
      "Bill",
    ]);
    await app.user.keyboard("{Escape}");
    await app.user.click(within(await nav()).getByRole("link", { name: "Expenses" }));
    await screen.findByRole("heading", { level: 1, name: "Expenses" });
    await app.user.click(screen.getByRole("link", { name: "Add" }));
    await waitFor(() => expect(app.path()).toBe("/expenses/new"));
  });

  it("is not there for a viewer", async () => {
    useSession.setState({ sampleRole: "viewer" });
    openApp("/");
    await screen.findByRole("table", { name: "Bills this month" });
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
  });
});

it("knows where every screen goes", () => {
  const kind = (path: string) => placeOf(path).kind;
  expect(["/", "/bills/", "/reports"].map(kind)).toEqual(["tab", "tab", "tab"]);
  expect(["/bills/one", "/expenses/one", "/reports/groceries"].map(kind)).toEqual(["record", "record", "record"]);
  expect(["/bills/new", "/bills/one/pay", "/expenses/one/edit"].map(kind)).toEqual(["form", "form", "form"]);
  expect(["/settings", "/export", "/sync", "/ask"].map(kind)).toEqual(["page", "page", "page", "page"]);
  expect(["/welcome", "/capture/review", "/sign-in", "/dev/gallery"].map(kind)).toEqual([
    "full",
    "full",
    "full",
    "full",
  ]);
});
