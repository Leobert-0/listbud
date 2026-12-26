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

describe("the receipts grid", () => {
  it("opens a receipt with its record in the panel, and the photo over the window", async () => {
    const app = openApp("/receipts");
    const tile = (await screen.findAllByRole("button", { name: /^Suki Supermarket/ }))[0] as HTMLElement;
    tile.focus();
    await app.user.keyboard("{Enter}");
    await screen.findByRole("heading", { level: 2, name: "Receipt" });
    expect(tile.getAttribute("aria-current")).toBe("true");
    await app.user.click(await screen.findByRole("button", { name: "Photo of the receipt" }));
    const large = within(await screen.findByRole("dialog"));
    large.getByRole("button", { name: "Rotate view" });
    await app.user.click(large.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(app.path()).toMatch(/^\/receipts\//);
    await app.user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(app.path()).toBe("/receipts"));
    await waitFor(() => expect(document.activeElement).toBe(tile));
  });

  it("links a receipt that has no record yet", async () => {
    const app = openApp("/receipts?show=unlinked");
    await app.user.click((await screen.findAllByRole("button", { name: /^Not linked yet/ }))[0] as HTMLElement);
    await app.user.click(await screen.findByRole("button", { name: "Link to a record" }));
    await screen.findByRole("dialog", { name: "What is this photo for?" });
  });
});

describe("the reports", () => {
  it("show 12 months, and the records of a category beside them", async () => {
    const app = openApp("/reports");
    const chart = await screen.findByRole("list", { name: /12 months/ });
    expect(within(chart).getAllByRole("listitem")).toHaveLength(12);
    const list = screen.getByRole("list", { name: "By category" });
    await app.user.click(within(list).getByRole("button", { name: /^Groceries/ }));
    await screen.findByRole("heading", { level: 2, name: "Groceries" });
    screen.getByRole("heading", { name: "Records in December" });
    expect(
      within(list)
        .getByRole("button", { name: /^Groceries/ })
        .getAttribute("aria-current"),
    ).toBe("true");
    // Another month is for both sides, and stays after closing.
    await app.user.click(within(screen.getByRole("list", { name: /12 months/ })).getByRole("button", { name: /^Nov/ }));
    await screen.findByRole("heading", { name: "Records in November" });
    await app.user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(app.path()).toBe("/reports"));
    await screen.findByText(/spent in November/);
  });
});
