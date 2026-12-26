import "fake-indexeddb/auto";
import { createLocalRepositories, openDb } from "@listbud/data";
import { err, newId, ok } from "@listbud/domain";
import { changeLanguage, initI18n } from "@listbud/i18n";
import { toast } from "@listbud/ui";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { createFakeCloud } from "./fakeCloud";
import { openApp, openAppWith, openLocalApp } from "./openApp";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T00:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", account: null, tabSearch: {} });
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

  it("answers a question from before the records were read, while the app reads them again", async () => {
    const { queryClient } = openApp("/ask");
    const field = await screen.findByLabelText("Your question");
    fireEvent.change(field, { target: { value: "What's overdue?" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      // As when the bills of the next months are planned, just after the start.
      await queryClient.cancelQueries();
      await queryClient.invalidateQueries();
    });
    await within(log()).findByText(/^Internet is 5 days overdue/);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not guess, and says what it needs", async () => {
    const app = openApp("/ask");
    await ask(app, "Why is it so high?");
    await screen.findByText("I can only answer common questions about your records. These work now:");
    // Signing in while offline does not make this a question for a server.
    act(() => useSession.setState({ account: { userId: "sample", email: "ana@example.com" } }));
    act(() => app.network.set({ connected: false, connection: "none" }));
    await ask(app, "Why is it so high?");
    await waitFor(() => expect(screen.getAllByText(/^I can only answer common questions/)).toHaveLength(2));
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

describe("a form in the conversation", () => {
  it("fills in a bill, marks what is missing, and saves it only after a tap", async () => {
    const app = openApp("/", "/ask");
    await ask(app, "I have a gym bill of 1,500");
    await within(log()).findByText("Check this bill, then save it.");
    const form = within(await screen.findByRole("form", { name: "Add a bill" }));
    expect(form.getByLabelText<HTMLInputElement>("Name").value).toBe("Gym");
    expect(form.getByLabelText<HTMLInputElement>("Amount").value).toBe("1,500.00");
    expect(form.getAllByText("Add this")).toHaveLength(2);
    await app.user.click(form.getByRole("button", { name: "Save bill" }));
    await waitFor(() => expect(form.queryByText("Add this")).toBeNull());
    expect(form.getByLabelText("First due date").getAttribute("aria-invalid")).toBe("true");

    await app.user.click(form.getByRole("radio", { name: "Rent or housing" }));
    fireEvent.change(form.getByLabelText("First due date"), { target: { value: "2026-12-29" } });
    await app.user.click(form.getByRole("button", { name: "Save bill" }));
    await within(log()).findByText("The bill is saved.");
    expect(screen.queryByRole("form", { name: "Add a bill" })).toBeNull();
    await app.user.click(await within(log()).findByRole("button", { name: /^Gym/ }));
    await waitFor(() => expect(app.path()).toMatch(/^\/bills\//));
  });

  it("saves an expense, and the next answer counts it", async () => {
    const app = openApp("/ask");
    await ask(app, "Bought medicine at Mercury Drug for 85.50 today");
    const form = within(await screen.findByRole("form", { name: "Add an expense" }));
    expect(form.getByRole<HTMLInputElement>("radio", { name: "Health and medicine" }).checked).toBe(true);
    await app.user.click(form.getByRole("button", { name: "Save expense" }));
    const saved = await within(log()).findByText("The expense is saved.");
    expect(document.activeElement).toBe(saved);
    await within(log()).findByRole("button", { name: /^Mercury Drug/ });
    await ask(app, "How much did we spend on health today?");
    await within(log()).findByText("₱85.50 was spent on Health and medicine today.");
  });

  it("keeps what was typed when the screen is left, and can be discarded", async () => {
    const app = openApp("/", "/ask");
    await ask(app, "Bought groceries for 640");
    await app.user.type(await screen.findByLabelText(/^Shop/), "Suki");
    await app.pressBack();
    await waitFor(() => expect(app.path()).toBe("/"));
    await app.user.click(await screen.findByRole("button", { name: "Ask about your records" }));
    expect((await screen.findByLabelText<HTMLInputElement>(/^Shop/)).value).toBe("Suki");
    await app.user.click(screen.getByRole("button", { name: "Discard" }));
    await screen.findByText("Nothing was saved.");
    expect(screen.queryByLabelText(/^Shop/)).toBeNull();
  });

  it("is not for a viewer", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const app = openApp("/ask");
    await screen.findByText(/^Ask when a bill is due/);
    expect(screen.queryByText(/^To add something/)).toBeNull();
    await ask(app, "Bought groceries for 640");
    await screen.findByText("You can look at these records, but not add to them.");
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
    await waitFor(() => expect(app.path()).toBe("/"));
    // For the same reason the page behind it stays marked as hidden. A browser takes the mark away.
    await app.user.click(await screen.findByRole("button", { name: "Ask about your records", hidden: true }));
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

describe("a question for the server", () => {
  const question = "Is Meralco dearer than before?";
  const reply = (text: string) => ok({ kind: "answer", answer: { text, records: [], draft: null, suggestions: [] } });
  function openWithServer(onlineAsk = true) {
    const cloud = createFakeCloud({ kind: "ready" });
    cloud.supportsOnlineAsk = onlineAsk;
    cloud.ask.mockResolvedValue(reply("It is the same as in November."));
    const app = openAppWith(createMemoryHistory({ initialEntries: ["/ask"] }), { cloud });
    act(() => useSession.setState({ account: { userId: "sample", email: "ana@example.com" } }));
    return { ...app, cloud };
  }

  it("keeps unsupported questions local in version 1 even with an account and the old preference", async () => {
    usePreferences.setState({ askOnDeviceOnly: false });
    const app = openWithServer(false);
    await screen.findByText("Questions and answers stay on this device.");
    await ask(app, question);
    await screen.findByText(/^I can only answer common questions/);
    expect(app.cloud.ask).not.toHaveBeenCalled();
  });

  it("goes there only when this device cannot answer it", async () => {
    const app = openWithServer();
    await screen.findByText(/^Questions that this device cannot answer go to an AI service/);
    await ask(app, "What's overdue?");
    await within(log()).findByText(/^Internet is 5 days overdue/);
    expect(app.cloud.ask).not.toHaveBeenCalled();
    await ask(app, question);
    await within(log()).findByText("It is the same as in November.");
    expect(app.cloud.ask).toHaveBeenCalledOnce();
  });

  it("stays here when Settings say so", async () => {
    usePreferences.setState({ askOnDeviceOnly: true });
    const app = openWithServer();
    await screen.findByText("Questions and answers stay on this device.");
    await ask(app, question);
    await screen.findByText(/^I can only answer common questions/);
    expect(app.cloud.ask).not.toHaveBeenCalled();
  });

  it.each([
    ["limit-reached", /^You have reached the limit for today/],
    ["not-found", /^I can only answer common questions/],
    ["offline", /^I need a connection/],
    ["unknown", /^I could not get an answer to that one/],
  ] as const)("without an answer (%s) says why, and offers what works", async (code, text) => {
    const app = openWithServer();
    app.cloud.ask.mockResolvedValue(err({ code, messageKey: "errors:ask.failed", context: "test" }));
    await ask(app, question);
    await screen.findByText(text);
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(3);
  });

  it("gives a viewer no form", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const app = openWithServer();
    const draft = { kind: "expense", merchant: "", categoryId: "", amountCentavos: null, spentOn: null };
    app.cloud.ask.mockResolvedValue(
      ok({ kind: "answer", answer: { text: "Here it is.", records: [], draft, suggestions: [] } }),
    );
    await ask(app, "We had lunch outside");
    await screen.findByText("You can look at these records, but not add to them.");
  });
});
