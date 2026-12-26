import type { initI18n, Language } from "@listbud/i18n";
import { expect, type Page } from "@playwright/test";

export type Size = "phone" | "wide";
export type ScreenshotOptions = { language: Language; size: Size };
type Words = Awaited<ReturnType<typeof initI18n>>["t"];
export type Stage = { page: Page; t: Words; language: Language };

/** `only` is for a screen that the other size does not have, or has under another number. */
export type Scene = { name: string; path: string; only?: Size; prepare?: (stage: Stage) => Promise<void> };

/** The IDs of the sample household do not change. The order is in packages/mocks/src/bills.ts. */
const billPath = (place: number) => `/bills/01SAMPB${String(place).padStart(19, "0")}`;
const INTERNET = billPath(2);
const SCHOOL_FEES = billPath(5);

/** Inside the app: loading a page again would bring the original household back. */
export async function goTo(page: Page, path: string): Promise<void> {
  await page.evaluate((to) => {
    history.pushState({}, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
  }, path);
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Everything that is due in the next 30 days. */
async function payEverything(stage: Stage): Promise<void> {
  const { page, t } = stage;
  const paid = [
    [1, "2026-12-28"],
    [2, "2026-12-20"],
    [3, "2026-12-31"],
    [4, "2027-01-01"],
    [5, "2027-01-04"],
    [6, "2027-01-07"],
    [2, "2027-01-20"],
  ] as const;
  for (const [place, due] of paid) {
    await goTo(page, `${billPath(place)}/pay?due=${due}`);
    // The bill of the water has not arrived, so its amount is empty.
    const amount = page.getByLabel(t("bills:payment.amount"), { exact: true });
    if ((await amount.inputValue()) === "") await amount.fill("498.60");
    await button(page, t("bills:pay.save")).click();
    await expect(amount).toBeHidden();
  }
  await goTo(page, "/");
  // The keyboard goes back to the last row, and its outline is not part of the screen.
  await expect(page.getByRole("heading", { name: t("home:bills.title") })).toBeVisible();
  await page.evaluate(() => requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur()));
}

async function ask({ page, t }: Stage, question: string): Promise<void> {
  await page.getByLabel(t("ask:field")).fill(question);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log").getByText(question)).toBeVisible();
}

export const scenes: readonly Scene[] = [
  { name: "01-welcome", path: "/welcome" },
  { name: "02-home-overdue", path: "/", only: "phone" },
  { name: "03-home-nothing-due", path: "/", prepare: payEverything },
  { name: "04-bills", path: "/bills" },
  { name: "05-add-a-bill", path: "/bills/new" },
  { name: "06-bill-part-paid", path: `${SCHOOL_FEES}?due=2027-01-04` },
  { name: "07-record-payment", path: `${INTERNET}/pay?due=2026-12-20` },
  { name: "08-expenses", path: "/expenses", only: "phone" },
  {
    name: "09-add-an-expense",
    path: "/expenses/new",
    async prepare(stage) {
      const amount = stage.page.getByLabel(stage.t("expenses:form.amount"), { exact: true });
      if (await amount.isEditable().catch(() => false)) await amount.fill("640");
    },
  },
  {
    name: "10-review-receipt",
    path: "/capture",
    prepare: ({ page, t }) => button(page, t("receipts:capture.take")).click(),
  },
  { name: "11-receipts", path: "/receipts" },
  { name: "12-receipt", path: "/receipts/01SAMPR0000000000000000001" },
  { name: "13-reports", path: "/reports" },
  { name: "14-electricity", path: "/reports/electricity" },
  { name: "15-budgets", path: "/budgets" },
  {
    name: "16-ask-due",
    path: "/ask",
    prepare: (stage) =>
      ask(stage, { en: "When is my electricity bill due?", fil: "Kailan ang bayaran ng kuryente?" }[stage.language]),
  },
  {
    name: "17-ask-draft",
    path: "/ask",
    prepare: (stage) =>
      ask(
        stage,
        { en: "Add a Netflix bill, 549 every month on the 15th", fil: "Magdagdag ng bill sa Netflix, 549 sa Enero 15" }[
          stage.language
        ],
      ),
  },
  { name: "18-reminders", path: "/reminders" },
  {
    name: "20-household-invite",
    path: "/household",
    prepare: ({ page, t }) => button(page, t("household:empty.action")).click(),
  },
  {
    name: "21-sync-conflict",
    path: "/sign-in",
    async prepare({ page, t }) {
      await page.getByLabel(t("welcome:account.email")).fill("liza@example.com");
      await page.locator("input[type=password]").fill("sample-password");
      await page.keyboard.press("Enter");
      await expect(page).not.toHaveURL(/sign-in/);
      await goTo(page, "/sync");
      await expect(page.getByRole("heading", { name: t("sync:conflict.title") })).toBeVisible();
    },
  },
  { name: "22-dashboard", path: "/", only: "wide" },
  { name: "23-expenses-table", path: "/expenses", only: "wide" },
];
