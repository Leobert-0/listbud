import { initI18n } from "@listbud/i18n";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

const TODAY = new Date("2026-12-25T04:00:00Z");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: TODAY });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

const rowsOf = (month: string) => within(screen.getByRole("list", { name: month })).getAllByRole("listitem");

describe("Bills with the sample household", () => {
  it("says what is left to pay, and which bill has no amount", async () => {
    openApp("/bills");
    // Internet 1,699.00 and Electricity 2,450.75. School fees are due in January.
    const line = await screen.findByText(/still to pay in December$/);
    expect(line.textContent).toContain("₱4,149.75");
    screen.getByText("1 bill has no amount yet");
  });

  it("groups by month, finished months last, with the overdue bill on top", async () => {
    openApp("/bills");
    // Planned when the app starts.
    await screen.findByRole("heading", { level: 2, name: "February 2027" });
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "December",
      "January 2027",
      "February 2027",
      "November",
      "October",
      "September",
      "August",
      "July",
    ]);
    expect(rowsOf("December")[0]?.textContent).toContain("Internet");
  });

  it("filters, keeps the filter in the address, and shows it again after another tab", async () => {
    const { user, path } = openApp("/bills");
    await user.click(await screen.findByRole("radio", { name: "Overdue" }));
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));

    await user.click(screen.getByRole("link", { name: "Expenses" }));
    await waitFor(() => expect(path()).toBe("/expenses"));
    await user.click(screen.getByRole("link", { name: /^Bills/ }));
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "Overdue" })).checked).toBe(true);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("opens with the filter of a link, and shows every bill for an unknown one", async () => {
    const first = openApp("/bills?status=paid");
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "Paid" })).checked).toBe(true);
    first.unmount();
    openApp("/bills?status=lost");
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "All" })).checked).toBe(true);
  });

  it("opens a bill", async () => {
    const { user, path } = openApp("/bills");
    await user.click(await screen.findByRole("button", { name: /^Internet.*Overdue/ }));
    await waitFor(() => expect(path()).toMatch(/^\/bills\/[^/]+$/));
  });
});

describe("Bills for a new household", () => {
  const start = async () => {
    usePreferences.setState({ started: false });
    const app = openApp("/welcome/household?step=create");
    await app.user.type(await screen.findByLabelText("Household name"), "Cruz household");
    await app.user.type(screen.getByLabelText("Your name"), "Ana");
    await app.user.click(screen.getByRole("button", { name: "Create household" }));
    await app.user.click(await screen.findByRole("link", { name: "Bills" }));
    return app;
  };

  it("says what will show here, without filters or a total", async () => {
    const { user, path } = await start();
    await screen.findByText("Bills you add will show here, soonest first.");
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByText(/to pay in/)).toBeNull();
    await user.click(screen.getByRole("link", { name: "Add a bill" }));
    await waitFor(() => expect(path()).toBe("/bills/new"));
  });
});
