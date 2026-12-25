import { describe, expect, it, vi } from "vitest";
import { expenseInputSchema } from "./expense/schema";
import { log, logError, logWarn, recentLogLines, setConsoleLogging } from "./log";
import { err } from "./result";
import { track } from "./track";

const lastLine = () => recentLogLines().at(-1);

describe("log", () => {
  it("keeps the last 200 lines", () => {
    for (let line = 1; line <= 205; line += 1) log("[test/log]", line);
    expect(recentLogLines()).toHaveLength(200);
    expect(recentLogLines()[0]).toMatch(/\[test\/log] 6$/);
    expect(lastLine()).toMatch(/\[test\/log] 205$/);
  });

  it("writes to the console only when the app asks for it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    logWarn("[test/log]", { waiting: 2 });
    expect(warn).not.toHaveBeenCalled();
    setConsoleLogging(true);
    logWarn("[test/log]", { waiting: 2 });
    setConsoleLogging(false);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[test/log] {"waiting":2}'));
  });
});

describe("logError", () => {
  it("never repeats what a person typed", () => {
    const cause = Object.assign(new TypeError("Puregold 1,284.50"), { code: "E1" });
    const failed = err({ code: "invalid-data", messageKey: "errors:record.invalid", cause, context: "[test/save]" });
    logError("[test/log]", !failed.ok && failed.error);
    expect(lastLine()).toMatch(/error \[test\/log] invalid-data \[test\/save] caused by TypeError E1$/);
    logError("[test/log]", "Puregold");
    expect(lastLine()).toMatch(/\[test\/log] string$/);
  });

  it("names the field that a schema refused, not its value", () => {
    logError("[test/log]", expenseInputSchema.safeParse({ amountCentavos: "Puregold" }).error);
    expect(lastLine()).toContain("amountCentavos:invalid_type");
    expect(lastLine()).not.toContain("Puregold");
  });
});

describe("track", () => {
  it("writes the event to the debug log", () => {
    track("payment_recorded", { method: "gcash", coversBalance: true });
    expect(lastLine()).toContain('[event/payment_recorded] {"method":"gcash","coversBalance":true}');
  });
});
