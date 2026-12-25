import { describe, expect, it } from "vitest";
import { billPeriodId, dueDatesUntil } from "./recurrence";

describe("dueDatesUntil", () => {
  it("clamps to a short month and then returns to the 31st", () => {
    const rule = { frequency: "monthly", firstDueOn: "2026-01-31", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2026-04-30")).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it.each([
    ["the 29th", "2026-12-29", ["2026-12-29", "2027-01-29", "2027-02-28", "2027-03-29"]],
    ["the 30th", "2026-12-30", ["2026-12-30", "2027-01-30", "2027-02-28", "2027-03-30"]],
    ["the 31st", "2026-12-31", ["2026-12-31", "2027-01-31", "2027-02-28", "2027-03-31"]],
    ["the 31st in a leap year", "2027-12-31", ["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31"]],
  ])("keeps %s through February", (_, firstDueOn, dates) => {
    const rule = { frequency: "monthly", firstDueOn, lastDueOn: null } as const;
    expect(dueDatesUntil(rule, dates.at(-1) ?? "")).toEqual(dates);
  });
  it("is on 29 February again only in a leap year", () => {
    const rule = { frequency: "yearly", firstDueOn: "2028-02-29", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2032-12-31")).toEqual([
      "2028-02-29",
      "2029-02-28",
      "2030-02-28",
      "2031-02-28",
      "2032-02-29",
    ]);
  });
  it("counts three months for a quarterly bill", () => {
    const rule = { frequency: "quarterly", firstDueOn: "2026-11-30", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2027-08-30")).toEqual(["2026-11-30", "2027-02-28", "2027-05-30", "2027-08-30"]);
  });
  it("has nothing before the first due date", () => {
    const rule = { frequency: "weekly", firstDueOn: "2027-03-01", lastDueOn: null } as const;
    expect(dueDatesUntil(rule, "2027-02-28")).toEqual([]);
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
