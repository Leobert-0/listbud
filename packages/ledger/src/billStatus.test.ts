import { todayInManila } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { billStatus } from "./billStatus";

const base = { dueOn: "2026-12-28", amountCentavos: 100_00, paidCentavos: 0, today: "2026-12-25" };

describe("billStatus", () => {
  it("is due soon on the due date itself", () => {
    expect(billStatus({ ...base, today: "2026-12-28" })).toBe("due-soon");
  });
  it("is overdue one day later", () => {
    expect(billStatus({ ...base, today: "2026-12-29" })).toBe("overdue");
  });
  it("turns overdue at midnight in Manila, not at midnight in London", () => {
    const at = (moment: string) => billStatus({ ...base, today: todayInManila(new Date(moment)) });
    expect(at("2026-12-28T15:59:59Z")).toBe("due-soon");
    expect(at("2026-12-28T16:00:00Z")).toBe("overdue");
  });
  it("is due soon from the seventh day before", () => {
    expect(billStatus({ ...base, today: "2026-12-20" })).toBe("upcoming");
    expect(billStatus({ ...base, today: "2026-12-21" })).toBe("due-soon");
  });
  it("still counts down when the amount is not known yet, also after a payment", () => {
    expect(billStatus({ ...base, amountCentavos: null, paidCentavos: 50_00 })).toBe("due-soon");
  });
  it("is not paid when one centavo is missing", () => {
    expect(billStatus({ ...base, paidCentavos: 99_99 })).toBe("due-soon");
  });
  it("is paid even when the payment came late", () => {
    expect(billStatus({ ...base, paidCentavos: 100_00, today: "2027-01-15" })).toBe("paid");
  });
});
