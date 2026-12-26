import { initI18n } from "@listbud/i18n";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

const TODAY = new Date("2026-12-25T04:00:00Z");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: TODAY });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: { payment: true } });
  await initI18n("en");
  return () => void vi.useRealTimers();
});

/** From the list, as a person does. */
async function openBill(row: RegExp) {
  const app = openApp("/bills");
  await app.user.click((await screen.findAllByRole("button", { name: row }))[0] as HTMLElement);
  await waitFor(() => expect(app.path()).toMatch(/^\/bills\/.+/));
  await screen.findByRole("heading", { level: 2, name: "Payments" });
  return app;
}
type User = ReturnType<typeof openApp>["user"];
const choose = async (user: User, item: string) => {
  await user.click(screen.getByRole("button", { name: "More for this bill" }));
  await user.click(await screen.findByRole("menuitem", { name: item }));
};
/** Of the newest toast: the ones of earlier tests are still leaving. */
const undo = async (user: User) => {
  await screen.findAllByRole("button", { name: "Undo" });
  const newest = document.querySelector<HTMLElement>("[data-sonner-toast][data-front=true]");
  await user.click(within(newest ?? document.body).getByRole("button", { name: "Undo" }));
};

describe("a bill", () => {
  it("shows the overdue one, its earlier bills, and opens one of them", async () => {
    const { user } = await openBill(/^Internet.*Overdue/);
    screen.getByText("₱1,699.00", { selector: ".text-stat-phone span" });
    screen.getByText("5 days overdue, was due Dec 20");
    screen.getByText("Payments for this bill will show here.");
    const earlier = within(screen.getByRole("list", { name: "Earlier bills" }));
    expect(earlier.getAllByRole("listitem")).toHaveLength(5);
    const trend = within(screen.getByRole("table", { name: "Last 6 bills" }));
    expect(trend.getAllByRole("row").map((row) => row.textContent)).toEqual([
      "Jul₱1,699.00",
      "Aug₱1,699.00",
      "Sep₱1,699.00",
      "Oct₱1,699.00",
      "Nov₱1,699.00",
      "Dec₱1,699.00",
    ]);
    await user.click(earlier.getByRole("button", { name: /^Nov\s20, 2026/ }));
    await screen.findByText("Paid Nov 20");
    expect(screen.queryByRole("link", { name: "Record payment" })).toBeNull();
  });

  it("shows what is left of a part-paid bill, and the payment with its details", async () => {
    const { user } = await openBill(/^School fees.*Upcoming/);
    screen.getByText("₱2,000.00 paid, ₱2,200.00 left");
    await user.click(within(screen.getByRole("list", { name: "Payments" })).getByRole("button"));
    const sheet = within(await screen.findByRole("dialog"));
    sheet.getByText("Cash");
    await user.click(sheet.getByRole("button", { name: "Delete payment" }));
    await waitFor(() => expect(screen.queryByText("₱2,000.00 paid, ₱2,200.00 left")).toBeNull());
    await undo(user);
    await screen.findByText("₱2,000.00 paid, ₱2,200.00 left");
  });

  it("takes the amount and the usage when the bill arrives", async () => {
    const { user } = await openBill(/^Water.*Not set yet/);
    await user.click(screen.getByRole("button", { name: "Enter the amount" }));
    const sheet = within(await screen.findByRole("dialog"));
    await user.type(sheet.getByLabelText("Amount"), "530.25");
    await user.type(sheet.getByLabelText(/^Usage in m³/), "20.5");
    await user.click(sheet.getByRole("button", { name: "Save amount" }));
    await screen.findByText("₱530.25", { selector: ".text-stat-phone span" });
    screen.getByText("20.5 m³", { selector: "dd *, dd" });
    await undo(user);
    await screen.findByText("Not set yet");
  });

  it("ends after the bill on the screen, and starts again", async () => {
    const { user } = await openBill(/^Electricity.*Due soon/);
    await choose(user, "End this bill");
    await screen.findByText("This bill has ended. The last due date is Dec 28.");
    screen.getByRole("link", { name: "Record payment" });
    await choose(user, "Start this bill again");
    await waitFor(() => expect(screen.queryByText(/^This bill has ended/)).toBeNull());
  });

  it("is gone from the list after a delete, and back after Undo", async () => {
    const { user, path } = await openBill(/^Internet.*Overdue/);
    await choose(user, "Delete bill");
    await waitFor(() => expect(path()).toBe("/bills"));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Internet/ })).toBeNull());
    await undo(user);
    await screen.findByRole("button", { name: /^Internet.*Overdue/ });
  });

  it("gives a viewer nothing to change", async () => {
    useSession.setState({ sampleRole: "viewer" });
    await openBill(/^Water.*Not set yet/);
    expect(screen.queryByRole("button", { name: "More for this bill" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Enter the amount" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Record payment" })).toBeNull();
  });
});

describe("recording a payment", () => {
  const amount = () => screen.getByLabelText<HTMLInputElement>("Amount");
  const save = (user: User) => user.click(screen.getByRole("button", { name: "Save payment" }));

  it("starts with the balance, today and the last method, and turns the badge to Paid", async () => {
    const { user, path } = await openBill(/^Internet.*Overdue/);
    await user.click(screen.getByRole("link", { name: "Record payment" }));
    await waitFor(() => expect(amount().value).toBe("1,699.00"));
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Today" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Maya" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Liza" }).checked).toBe(true);
    await user.type(screen.getByLabelText(/^Reference number/), "TEST-1");
    await save(user);

    await waitFor(() => expect(path()).toMatch(/^\/bills\/[^/]+$/));
    await screen.findByText("Paid Dec 25");
    screen.getByText("Payment saved");
    expect(screen.queryByRole("link", { name: "Record payment" })).toBeNull();
  });

  it("says what a smaller and a larger amount mean, and keeps the balance", async () => {
    const { user } = await openBill(/^Internet.*Overdue/);
    await user.click(screen.getByRole("link", { name: "Record payment" }));
    await waitFor(() => expect(amount().value).toBe("1,699.00"));
    await user.clear(amount());
    await user.type(amount(), "16990");
    screen.getByText("This is ₱15,291.00 more than what is left to pay.");
    await user.clear(amount());
    await user.type(amount(), "699");
    screen.getByText("₱1,000.00 will be left to pay.");
    await save(user);
    await screen.findByText("₱699.00 paid, ₱1,000.00 left");
  });

  it("sets an amount that was not known, and Undo takes both back", async () => {
    const { user } = await openBill(/^Water.*Not set yet/);
    await user.click(screen.getByRole("link", { name: "Record payment" }));
    await screen.findByText("This also becomes the amount of the bill.");
    await user.type(amount(), "498.10");
    await save(user);
    await screen.findByText("Paid Dec 25");
    await undo(user);
    await screen.findByText("Not set yet");
  });

  it("refuses a day that has not come", async () => {
    const { user, path } = await openBill(/^Internet.*Overdue/);
    await user.click(screen.getByRole("link", { name: "Record payment" }));
    fireEvent.change(await screen.findByLabelText("Choose a date"), { target: { value: "2026-12-26" } });
    await save(user);
    await screen.findByText("Choose today or an earlier day");
    expect(path()).toMatch(/\/pay$/);
  });

  it("leaves nothing overdue after the last overdue bill is paid", async () => {
    useSession.setState({ tabSearch: { "/bills": { status: "overdue" } } });
    const { user } = openApp("/bills?status=overdue");
    await user.click(await screen.findByRole("button", { name: /^Internet/ }));
    await user.click(await screen.findByRole("link", { name: "Record payment" }));
    await waitFor(() => expect(amount().value).toBe("1,699.00"));
    await save(user);
    await screen.findByText("Paid Dec 25");
    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByText("No bills match this filter.");
    await user.click(screen.getByRole("button", { name: "Show all bills" }));
    await screen.findByRole("list", { name: "December" });
  });
});
