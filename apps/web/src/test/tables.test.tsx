import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDrafts } from "@/stores/drafts";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";
import { installWidth, setWidth } from "./setWidth";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  useDrafts.setState({ drafts: {} });
  usePreferences.setState({ ...usePreferences.getInitialState(), started: true, askedForReminders: true });
  await initI18n("en");
  installWidth();
  setWidth(1440);
  return () => {
    setWidth(390);
    vi.useRealTimers();
  };
});

const headers = (table: HTMLElement) =>
  within(table)
    .getAllByRole("columnheader")
    .map(({ textContent }) => textContent);
const rowOf = (text: string | RegExp) => screen.getAllByText(text)[0]?.closest("tr") as HTMLElement;

describe("the bills table", () => {
  it("has every column and sorts by any of them", async () => {
    const app = openApp("/bills");
    const table = await screen.findByRole("table", { name: "Bills" });
    expect(headers(table)).toEqual(["Bill", "Category", "Due", "Amount", "Left to pay", "Status"]);
    await app.user.click(within(table).getByRole("button", { name: "Amount" }));
    await app.user.click(within(table).getByRole("button", { name: "Amount" }));
    expect(within(table).getAllByRole("row")[1]?.textContent).toMatch(/^Rent/);
  });

  it("opens a bill from the keyboard, and goes back to its row with Escape", async () => {
    const app = openApp("/bills");
    await screen.findByRole("table", { name: "Bills" });
    const row = rowOf("Electricity");
    row.focus();
    await app.user.keyboard("{Enter}");
    const title = await screen.findByRole("heading", { level: 2, name: "Electricity" });
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(rowOf("Electricity").getAttribute("aria-current")).toBe("true");
    await app.user.keyboard("{Escape}");
    await waitFor(() => expect(app.path()).toBe("/bills"));
    await waitFor(() => expect(document.activeElement).toBe(rowOf("Electricity")));
  });

  it("keeps the panel open when Escape closes a menu in it", async () => {
    const app = openApp("/bills");
    await screen.findByRole("table", { name: "Bills" });
    await app.user.click(rowOf("Electricity"));
    await app.user.click(await screen.findByRole("button", { name: "More for this bill" }));
    await screen.findByRole("menu");
    await app.user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(app.path()).toMatch(/^\/bills\//);
  });
});

describe("the expenses table", () => {
  it("adds one expense after another without the mouse", async () => {
    const app = openApp("/expenses");
    const table = await screen.findByRole("table", { name: "Expenses" });
    const shop = await within(table).findByRole<HTMLInputElement>("textbox", { name: /^Shop/ });
    shop.focus();
    await app.user.keyboard("Tindahan");
    await app.user.tab();
    await app.user.keyboard("Groc");
    await app.user.tab();
    await app.user.keyboard("321.50{Enter}");
    const added = await screen.findByText("Tindahan");
    expect(added.closest("tr")?.textContent).toMatch(/Groceries₱321\.50/);
    await waitFor(() => expect(shop.value).toBe(""));
    expect(document.activeElement).toBe(within(table).getByLabelText("Date"));
    await screen.findByText("Expense saved");
  });

  it("says what is missing, and goes to it", async () => {
    const app = openApp("/expenses");
    const table = await screen.findByRole("table", { name: "Expenses" });
    const amount = await within(table).findByRole("textbox", { name: "Amount" });
    amount.focus();
    await app.user.keyboard("50{Enter}");
    await within(table).findByText("Choose a category");
    expect(document.activeElement).toBe(within(table).getByRole("combobox", { name: "Category" }));
  });

  it("gives what was typed to the form in the panel, and takes it back", async () => {
    const app = openApp("/expenses");
    const table = await screen.findByRole("table", { name: "Expenses" });
    await app.user.type(await within(table).findByRole("textbox", { name: /^Shop/ }), "Suki");
    await app.user.click(screen.getByRole("link", { name: "Add" }));
    await screen.findByRole("heading", { level: 2, name: "Add an expense" });
    const fields = screen.getAllByRole<HTMLInputElement>("textbox", { name: /^Shop/ });
    expect(fields.map(({ value }) => value)).toEqual(["Suki"]);
    await app.user.type(fields[0] as HTMLElement, " ni Ana{Escape}");
    await waitFor(() => expect(app.path()).toBe("/expenses"));
    expect((await screen.findByRole<HTMLInputElement>("textbox", { name: /^Shop/ })).value).toBe("Suki ni Ana");
  });

  it("has the total of the filter, and no entry row for a viewer", async () => {
    useSession.setState({ sampleRole: "viewer" });
    openApp("/expenses?q=suki");
    const table = await screen.findByRole("table", { name: "Expenses" });
    const pesos = (row: Element | undefined) =>
      Number(/₱([\d,]+\.\d\d)/.exec(row?.textContent ?? "")?.[1]?.replace(/,/g, ""));
    const rows = within(table).getAllByRole("row").slice(1);
    const total = rows.pop();
    expect(total?.textContent).toMatch(/^Total/);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.reduce((sum, row) => sum + Math.round(pesos(row) * 100), 0)).toBe(Math.round(pesos(total) * 100));
    expect(within(table).queryByRole("textbox")).toBeNull();
  });
});
