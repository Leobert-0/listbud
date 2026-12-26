import "fake-indexeddb/auto";
import { createLocalRepositories, openDb } from "@listbud/data";
import { newId } from "@listbud/domain";
import { changeLanguage, initI18n } from "@listbud/i18n";
import { toast } from "@listbud/ui";
import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openLocalApp } from "./openApp";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {} });
  usePreferences.setState({ ...usePreferences.getInitialState(), started: true, askedForReminders: true });
  await initI18n("en");
  return () => {
    toast.dismiss();
    vi.useRealTimers();
  };
});

type App = ReturnType<typeof openApp>;
const log = () => screen.getByRole("log", { name: "Questions and answers" });
async function ask({ user }: App, question: string) {
  await user.type(await screen.findByLabelText("Your question"), question);
  await user.click(screen.getByRole("button", { name: "Send" }));
}

describe("Ask", () => {
  it("answers with a row that opens the bill, and the answer is still there on the way back", async () => {
    const app = openApp("/", "/ask");
    await ask(app, "When is my electricity bill due?");
    await within(log()).findByText("Electricity is due Dec 28. The amount is ₱2,450.75.");
    expect(screen.getByLabelText<HTMLInputElement>("Your question").value).toBe("");
    await app.user.click(await within(log()).findByRole("button", { name: /^Electricity/ }));
    await waitFor(() => expect(app.path()).toMatch(/^\/bills\//));
    await app.pressBack();
    await within(log()).findByText(/^Electricity is due Dec 28/);
  });

  it("offers questions that work, and not the one that was just asked", async () => {
    const { user } = openApp("/ask");
    await user.click(await screen.findByRole("button", { name: "What's overdue?" }));
    await within(log()).findByText(/^Internet is 5 days overdue/);
    const offered = within(await screen.findByRole("region", { name: "You can ask" })).getAllByRole("button");
    expect(offered.map(({ textContent }) => textContent)).toEqual([
      "When is Electricity due?",
      "How much did we spend this month?",
      "How much do we still need to pay this month?",
    ]);
  });

  it("does not guess, and says what it needs", async () => {
    const app = openApp("/ask");
    await ask(app, "Why is it so high?");
    await screen.findByText("I can only answer common questions about your records. These work now:");
    act(() => app.network.set({ connected: false, connection: "none" }));
    await ask(app, "Why is it so high?");
    await screen.findByText("I need a connection for that one. These work now:");
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(3);
  });

  it("answers in the language of the app", async () => {
    const app = openApp("/ask");
    await screen.findByLabelText("Your question");
    act(() => void usePreferences.setState({ language: "fil" }));
    await act(() => changeLanguage("fil"));
    await app.user.type(await screen.findByLabelText("Tanong mo"), "Kailan ang bayaran ng kuryente?{Enter}");
    await screen.findByText("Sa Dis 28 ang bayaran ng Electricity. ₱2,450.75 ang halaga.");
  });

  it("shows the photo of a receipt", async () => {
    const app = openApp("/", "/ask");
    await ask(app, "Show the receipt for the electricity bill");
    await within(log()).findByText(/^Here (is the receipt|are \d receipts) of Electricity/);
    await app.user.click(
      within(await screen.findByRole("list", { name: "Receipts" })).getAllByRole("button")[0] as HTMLElement,
    );
    await waitFor(() => expect(app.path()).toMatch(/^\/receipts\//));
  });

  it("can be cleared, and Undo brings it back", async () => {
    const app = openApp("/ask");
    await ask(app, "What's overdue?");
    await screen.findByText(/^Internet is 5 days overdue/);
    await app.user.click(screen.getByRole("button", { name: "Clear" }));
    await screen.findByText(/^Ask when a bill is due/);
    await app.user.click(await screen.findByRole("button", { name: "Undo" }));
    await screen.findByText(/^Internet is 5 days overdue/);
  });
});

describe("the Ask sheet", () => {
  it("opens over a screen, closes when a record opens, and shares its conversation with the Ask screen", async () => {
    const app = openApp("/");
    await app.user.click(await screen.findByRole("button", { name: "Ask about your records" }));
    const sheet = await screen.findByRole("dialog", { name: "Ask" });
    await app.user.type(within(sheet).getByLabelText("Your question"), "What's overdue?{Enter}");
    await app.user.click(await within(sheet).findByRole("button", { name: /^Internet/ }));
    await waitFor(() => expect(app.path()).toMatch(/^\/bills\//));
    // jsdom has no animations, so a closed sheet stays in the page.
    await waitFor(() => expect(sheet.dataset.state).toBe("closed"));
    await app.pressBack();
    await app.user.click(await screen.findByRole("button", { name: "Ask about your records" }));
    await app.user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.getByRole("dialog").dataset.state).toBe("closed"));
    await app.user.click(screen.getByRole("button", { name: "Ask about your records", hidden: true }));
    await app.user.click(await screen.findByRole("link", { name: "Full screen" }));
    await waitFor(() => expect(app.path()).toBe("/ask"));
    expect(await screen.findAllByText(/^Internet is 5 days overdue/)).not.toHaveLength(0);
  });
});

it("says that it is looking, and can try again after a failure", async () => {
  const db = openDb(`test-${newId()}`);
  let reading: "works" | "hangs" | "fails" = "works";
  db.use({
    stack: "dbcore",
    name: "slow or broken",
    create: (core) => ({
      ...core,
      table: (name) => {
        const table = core.table(name);
        return {
          ...table,
          query: (request) => {
            if (reading === "hangs") return new Promise(() => undefined);
            return reading === "fails" ? Promise.reject(new Error("broken")) : table.query(request);
          },
        };
      },
    }),
  });
  await createLocalRepositories(db).households.create({ name: "Cruz household", displayName: "Ana" });
  const app = openLocalApp(db, "/ask");
  await screen.findByRole("button", { name: "How much did we spend this month?" });

  reading = "fails";
  await ask(app, "How much did we spend today?");
  const alert = await screen.findByRole("alert");
  reading = "works";
  await app.user.click(within(alert).getByRole("button", { name: "Try again" }));
  await screen.findByText("Nothing was spent today.");
  expect(screen.queryByRole("alert")).toBeNull();

  reading = "hangs";
  await ask(app, "How much did we spend yesterday?");
  await within(log()).findByText("Looking through your records");
  expect(screen.queryByRole("region", { name: "You can ask" })).toBeNull();
  app.unmount();
  await db.delete();
});

it("keeps the conversation on the device, and uses new records at once", async () => {
  const db = openDb(`test-${newId()}`);
  const repositories = createLocalRepositories(db);
  await repositories.households.create({ name: "Cruz household", displayName: "Ana" });
  const first = openLocalApp(db, "/ask");
  await ask(first, "How much did we spend today?");
  await screen.findByText("Nothing was spent today.");
  const saved = await repositories.expenses.save({
    amountCentavos: 640_00,
    categoryId: "groceries",
    spentOn: "2026-12-25",
    merchant: "Suki",
    method: "cash",
    paidBy: null,
    note: "",
  });
  expect(saved.ok).toBe(true);
  await ask(first, "How much did we spend today?");
  await screen.findByText("₱640.00 was spent today.");
  first.unmount();

  const second = openLocalApp(db, "/ask");
  await screen.findByText("₱640.00 was spent today.");
  await screen.findByRole("button", { name: /^Suki/ });
  second.unmount();
  await db.delete();
});
