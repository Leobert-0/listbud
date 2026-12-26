import type { Reminder } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import type { BillSummary } from "@listbud/ledger";
import { expect, it } from "vitest";
import { reminderNotifications } from "./reminderNotifications";

const FIRE_AT = "2026-12-27T01:00:00.000Z";
const summary = (name: string, amountCentavos: number | null, paidCentavos = 0) =>
  ({ bill: { name }, period: { id: name, amountCentavos }, paidCentavos }) as BillSummary;
const reminder = (id: number, billPeriodId: string, daysBefore = 1): Reminder => ({
  id,
  billPeriodId,
  daysBefore,
  fireAt: FIRE_AT,
});

const wordsIn = async (language: "en" | "fil") =>
  (await initI18n(language)).getFixedT(language, ["reminders", "home", "bills"] as const);

async function texts(reminders: Reminder[], unpaid: BillSummary[], language: "en" | "fil" = "en", hideAmounts = false) {
  const t = await wordsIn(language);
  return reminderNotifications({ reminders, unpaid, hideAmounts, t }).map(({ title, body }) => `${title}. ${body}`);
}

it("says which bill, when, and how much is left", async () => {
  const unpaid = [summary("Meralco", 2450_75), summary("Maynilad", null), summary("Rent", 12000_00, 5000_00)];
  expect(await texts([reminder(1, "Meralco"), reminder(2, "Maynilad", 0), reminder(3, "Rent", 3)], unpaid)).toEqual([
    "Meralco is due tomorrow. ₱2,450.75",
    "Maynilad is due today. Add the amount when the bill arrives.",
    "Rent is due in 3 days. ₱7,000.00 left",
  ]);
});

it("leaves every amount out when they are hidden", async () => {
  const unpaid = [summary("Meralco", 2450_75), summary("Maynilad", null), summary("Rent", 12000_00, 5000_00)];
  const reminders = [reminder(1, "Meralco"), reminder(2, "Maynilad", 0), reminder(3, "Rent", 3)];
  expect(await texts(reminders, unpaid, "en", true)).toEqual([
    "Meralco is due tomorrow. Open ListBud to see the amount.",
    "Maynilad is due today. Add the amount when the bill arrives.",
    "Rent is due in 3 days. Open ListBud to see the amount.",
  ]);
});

it("puts more than two that are due on the same day together", async () => {
  const names = ["Meralco", "Maynilad", "Rent"];
  const unpaid = names.map((name) => summary(name, 100_00));
  const all = names.map((name, index) => reminder(index + 1, name));
  expect(await texts(all.slice(0, 2), unpaid)).toHaveLength(2);
  expect(await texts(all, unpaid)).toEqual(["3 bills are due tomorrow. Meralco, Maynilad, Rent"]);
  expect(await texts(all, unpaid, "fil")).toEqual(["Bukas ang bayaran ng 3 bill. Meralco, Maynilad, Rent"]);
  // At the same time, but due on another day.
  expect(await texts([...all, reminder(4, "Meralco", 3)], unpaid)).toHaveLength(2);
  const t = await wordsIn("en");
  expect(reminderNotifications({ reminders: all, unpaid, hideAmounts: false, t })[0]).toMatchObject({
    id: 1,
    billPeriodId: null,
  });
});
