import { describe, expect, it } from "vitest";
import { billPeriodId, dueDatesUntil } from "./recurrence";

describe("dueDatesUntil", () => {
  it("clamps to a short month and then returns to the 31st", () => {
    const rule = { frequency: "monthly", firstDueOn: "2026-01-31", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2026-04-30")).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("stops at the last due date", () => {
    const rule = { frequency: "weekly", firstDueOn: "2026-12-01", lastDueOn: "2026-12-10" } as const;
    expect(dueDatesUntil(rule, "2026-12-31")).toEqual(["2026-12-01", "2026-12-08"]);
  });
  it("happens once for a bill that does not repeat", () => {
    const rule = { frequency: "once", firstDueOn: "2026-12-01", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2027-12-31")).toEqual(["2026-12-01"]);
  });
});

describe("billPeriodId", () => {
  it("is the same on every device", () => expect(billPeriodId("b1", "2026-12-28")).toBe("b1_2026-12-28"));
});
