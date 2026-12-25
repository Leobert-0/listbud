import { expect, type Page, test } from "@playwright/test";

const NOW = "2026-12-25T09:00:00+08:00";

/** Opens the app once with a connection, as installing it does, and then takes the network away for good. */
async function openThenGoOffline(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  // Without this the rest could pass with the network still there.
  expect(
    await page.evaluate(() =>
      fetch(`/not-cached?${Math.random()}`).then(
        () => "online",
        () => "offline",
      ),
    ),
  ).toBe("offline");
  await page.reload();
}

async function createHousehold(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Start on this device" }).click();
  await page.getByRole("button", { name: /^Create a household/ }).click();
  await page.getByLabel("Household name").fill("Test household");
  await page.getByLabel("Your name").fill("Ana");
  await page.getByRole("button", { name: "Create household" }).click();
  await expect(page.getByRole("heading", { name: "Test household" })).toBeVisible();
}

let problems: string[];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await openThenGoOffline(page);
});
test.afterEach(() => expect(problems).toEqual([]));

test("a household, a bill, a payment and an expense are saved without a connection", async ({ page }) => {
  await createHousehold(page);

  await page.goto("/bills/new");
  await page.getByText("Internet", { exact: true }).click();
  await page.getByText("Converge", { exact: true }).click();
  await page.getByLabel(/^Amount/).fill("1699");
  await page.getByLabel("First due date").fill("2026-12-28");
  await page.getByRole("button", { name: "Save bill" }).click();
  await expect(page.getByText("Bill saved")).toBeVisible();

  await page.goto("/bills");
  await page.getByRole("button", { name: /^Converge In 3 days 1699 pesos/ }).click();
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.getByLabel("Amount").fill("1000");
  await page.getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByText("₱1,000.00 paid, ₱699.00 left")).toBeVisible();

  await page.goto("/expenses/new");
  await page.getByLabel("Amount").fill("245.50");
  await page.getByText("Groceries", { exact: true }).click();
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(page.getByText("Expense saved")).toBeVisible();

  // Closing the page and opening another one is what the person does. The network is still off.
  const context = page.context();
  await page.close();
  const again = await context.newPage();
  again.on("pageerror", (error) => problems.push(error.message));
  await again.clock.setFixedTime(new Date(NOW));
  await again.goto("/");
  await expect(again.getByRole("heading", { name: "Test household" })).toBeVisible();
  // 1,000.00 of the bill and 245.50 of groceries.
  await expect(again.getByRole("main")).toContainText("₱1,245.50");
  await expect(again.getByRole("main")).toContainText("₱699.00");
  await again.goto("/bills");
  await expect(again.getByRole("button", { name: /^Converge In 3 days ₱699\.00 left/ })).toBeVisible();
  await again.goto("/expenses");
  await expect(again.getByRole("button", { name: /^Groceries.*245 pesos and 50 centavos/ })).toBeVisible();
});

test("every screen opens at its own address without a connection", async ({ page }) => {
  await createHousehold(page);
  for (const path of [
    ...["/", "/bills", "/bills/new", "/expenses", "/expenses/new", "/receipts", "/reports", "/ask"],
    ...["/settings", "/categories"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("main"), path).toBeVisible();
    await expect(page.getByText("Something went wrong"), path).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(path);
  }
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check("16px Inter")))).toBe(true);
});

test("an expense that was not saved is offered again without a connection", async ({ page }) => {
  await createHousehold(page);
  await page.goto("/expenses/new");
  await page.getByLabel("Amount").fill("99.75");
  await page.getByText("Groceries", { exact: true }).click();
  await page.reload();
  await expect(page.getByText("This is what you typed earlier today.")).toBeVisible();
  await expect(page.getByLabel("Amount")).toHaveValue("99.75");
  await expect(page.getByRole("radio", { name: "Groceries" })).toBeChecked();
});

test("signing in says that it needs a connection, and offers the device", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByText("You need a connection to sign in.")).toBeVisible();
  await page.getByRole("link", { name: "Continue without an account" }).click();
  await expect(page.getByRole("heading", { name: "Set up your household" })).toBeVisible();
});
