import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

// jsdom never ends the closing animation of a sheet, so the page behind it stays hidden for getByRole.
const fact = (words: RegExp) => screen.findByRole("heading", { level: 2, name: words, hidden: true });
const button = (name: string | RegExp) => screen.findByRole("button", { name, hidden: true });
/** In centavos, from the words for screen readers. */
const spokenIn = (element: Element) => {
  const text = element.querySelector(".sr-only")?.textContent ?? "";
  const [, pesos = "0"] = /(\d+) pesos?/.exec(text) ?? [];
  const [, centavos = "0"] = /(\d+) centavos?/.exec(text) ?? [];
  return Number(pesos) * 100 + Number(centavos);
};

describe("reports", () => {
  it("opens on this month, and its categories add up to the total", async () => {
    openApp("/reports");
    const title = await fact(/spent so far in December$/);
    screen.getByText(/this time in November$/);
    const rows = within(screen.getByRole("list", { name: "By category" })).getAllByRole("listitem");
    const amounts = rows.map(spokenIn);
    expect(amounts.length).toBeGreaterThan(3);
    expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBe(spokenIn(title));
    expect(amounts).toEqual(amounts.toSorted((a, b) => b - a));
    expect(await button("Month after")).toHaveProperty("disabled", true);
  });

  it("shows the same total as Home, which opens the month that is tapped", async () => {
    const { user, path } = openApp("/");
    const onHome = (await fact(/spent so far in December$/)).textContent;
    const chart = within(screen.getByRole("list", { name: "Spending in 6 months" }));
    await user.click(chart.getByRole("button", { name: /^Nov/ }));
    await fact(/ spent in November$/);
    expect(path()).toBe("/reports");
    await user.click(await button("Month after"));
    expect((await fact(/spent so far in December$/)).textContent).toBe(onHome);
  });

  it("goes from month to month with the arrows, the list and the chart", async () => {
    const { user } = openApp("/reports");
    await user.click(await button("Month before"));
    await fact(/ spent in November$/);
    screen.getByText(/ than in October$/);
    await user.click(await button(/^Choose a month.*November$/));
    await user.click(await button("October"));
    await fact(/ spent in October$/);
    const chart = within(screen.getByRole("list", { name: "Spending in 6 months", hidden: true }));
    await user.click(chart.getByRole("button", { name: /^Dec/, hidden: true }));
    await fact(/spent so far in December$/);
  });

  it("keeps the month while the person looks at another tab", async () => {
    const { user } = openApp("/reports?month=2026-11");
    await fact(/ spent in November$/);
    await user.click(screen.getByRole("link", { name: "Receipts" }));
    await waitFor(() => expect(screen.queryByText(/ spent in November$/)).toBeNull());
    await user.click(screen.getByRole("link", { name: "Reports" }));
    await fact(/ spent in November$/);
  });

  it("shows this month for a link that makes no sense", async () => {
    openApp("/reports?month=2031-13");
    await fact(/spent so far in December$/);
  });
});

describe("one category", () => {
  const rows = (name: string) =>
    within(screen.getByRole("list", { name }))
      .getAllByRole("button")
      .map((row) => row as HTMLElement);

  it("opens from the reports of a month, with the same total and the records that make it", async () => {
    const { user, path } = openApp("/reports?month=2026-11");
    await fact(/ spent in November$/);
    const bar = rows("By category").find((row) => row.textContent?.includes("Groceries")) as HTMLElement;
    const total = spokenIn(bar);
    await user.click(bar);
    await screen.findByText("spent in November");
    expect(path()).toBe("/reports/groceries");
    expect(spokenIn(screen.getByText("spent in November").parentElement as HTMLElement)).toBe(total);
    const records = rows("Records in November");
    expect(records.map(spokenIn).reduce((sum, amount) => sum + amount, 0)).toBe(total);
    await user.click(records[0] as HTMLElement);
    await waitFor(() => expect(path()).toMatch(/^\/expenses\//));
  });

  it("shows six or twelve months that end with the chosen one", async () => {
    const { user } = openApp("/reports/groceries?month=2026-11");
    const table = within(await screen.findByRole("table", { name: "6 months up to November" }));
    expect(table.getAllByRole("row")).toHaveLength(6);
    await user.click(screen.getByRole("radio", { name: "12 months" }));
    const long = within(await screen.findByRole("table", { name: "12 months up to November" }));
    expect(long.getAllByRole("rowheader").at(-1)?.textContent).toBe("Nov");
    expect(long.getAllByRole("row")).toHaveLength(12);
  });

  it("shows the usage and the price per unit of electricity, and opens its bill", async () => {
    const { user, path } = openApp("/reports/electricity?month=2026-11");
    await fact(/^\d+ kWh on the November bill$/);
    screen.getByRole("table", { name: "Usage in kWh" });
    screen.getByRole("table", { name: "Price per kWh" });
    const [first] = rows("Records in November");
    expect(first?.textContent).toMatch(/Paid Nov/);
    await user.click(first as HTMLElement);
    await waitFor(() => expect(path()).toMatch(/^\/bills\//));
  });

  it("has no usage for other categories, and says when a month is empty", async () => {
    openApp("/reports/groceries?month=2026-08");
    await screen.findByText("No payments or expenses in August.");
    expect(screen.queryByText(/kWh/)).toBeNull();
  });

  it("shows Other for a category that is gone", async () => {
    openApp("/reports/not-there");
    await screen.findByRole("heading", { level: 1, name: "Other" });
    await screen.findByText("spent so far in December");
  });
});
