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
  it("is not paid when one centavo is missing", () => {
    expect(billStatus({ ...base, paidCentavos: 99_99 })).toBe("due-soon");
  });
  it("is paid even when the payment came late", () => {
    expect(billStatus({ ...base, paidCentavos: 100_00, today: "2027-01-15" })).toBe("paid");
  });
});
