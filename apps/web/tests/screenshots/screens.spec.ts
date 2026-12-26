import { initI18n } from "@listbud/i18n";
import { test as base, expect } from "@playwright/test";
import { type ScreenshotOptions, scenes } from "./scenes";

const NOW = "2026-12-25T09:00:00+08:00";

const test = base.extend<ScreenshotOptions>({
  language: ["en", { option: true }],
  size: ["phone", { option: true }],
});

for (const { name, path, only, prepare } of scenes) {
  test(name, async ({ page, language, size }) => {
    test.skip(only !== undefined && only !== size, "The other size has it");
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (entry) => entry.type() === "error" && problems.push(entry.text()));
    await page.clock.setFixedTime(new Date(NOW));
    await page.addInitScript(
      (state) => localStorage.setItem("CapacitorStorage.listbud-preferences", JSON.stringify({ state, version: 0 })),
      { started: name !== "01-welcome", language, reduceMotion: true, askedForReminders: true },
    );
    await page.goto(path);
    const { t } = await initI18n(language);
    await prepare?.({ page, t, language });

    // Nothing is still loading, and no message lies over the screen.
    await expect(page.locator(".animate-shimmer, .animate-spin, [aria-busy=true]")).toHaveCount(0);
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 15_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    // No screen may be wider than the phone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/${language}/${size}/${name}.png`, caret: "hide" });
    expect(problems).toEqual([]);
  });
}
