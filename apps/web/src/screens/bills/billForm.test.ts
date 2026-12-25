import { billSchema } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { type BillFormInput, billFormOf, billFormSchema, billToSave, emptyBillForm } from "./billForm";

const TODAY = "2026-12-25";
const filled: BillFormInput = {
  ...emptyBillForm(),
  categoryId: "electricity",
  name: " Meralco house ",
  amountCentavos: 2450_75,
  firstDueOn: "2026-12-28",
};
const context = { id: "b1", original: null, providers: ["Meralco"], today: TODAY };
const save = (input: BillFormInput, extra = {}) => billToSave(billFormSchema.parse(input), { ...context, ...extra });
const problems = (input: BillFormInput) =>
  billFormSchema.safeParse(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`) ?? [];

describe("the bill form", () => {
  it("names every missing field at once", () => {
    expect(problems(emptyBillForm()).sort()).toEqual([
      "amountCentavos errors:amount.aboveZero",
      "categoryId errors:category.required",
      "firstDueOn errors:date.invalid",
      "name errors:name.required",
    ]);
  });

  it("needs an amount only when it is always the same, and never takes zero", () => {
    expect(problems({ ...filled, amountCentavos: null, amountVaries: true })).toEqual([]);
    expect(problems({ ...filled, amountCentavos: 0, amountVaries: true })).toHaveLength(1);
    expect(problems({ ...filled, amountCentavos: 0 })).toHaveLength(1);
  });

  it("keeps a fixed amount on the bill, and finds the company in the name", () => {
    expect(save(filled)).toMatchObject({
      input: {
        id: "b1",
        name: "Meralco house",
        provider: "Meralco",
        defaultAmountCentavos: 2450_75,
        accountLabel: null,
      },
      firstAmountCentavos: null,
    });
  });

  it("gives an amount that changes to the first bill only", () => {
    expect(save({ ...filled, amountVaries: true })).toMatchObject({
      input: { defaultAmountCentavos: null },
      firstAmountCentavos: 2450_75,
    });
  });

  it("gives no first amount to a bill more than 60 days away, or to one that is edited", () => {
    const original = billSchema.parse({
      ...save(filled).input,
      householdId: "h",
      rev: 1,
      updatedAt: "2026-12-01T00:00:00.000Z",
      deletedAt: null,
    });
    expect(save({ ...filled, amountVaries: true, firstDueOn: "2027-02-23" }).firstAmountCentavos).toBe(2450_75);
    expect(save({ ...filled, amountVaries: true, firstDueOn: "2027-02-24" }).firstAmountCentavos).toBeNull();
    expect(save({ ...filled, amountVaries: true }, { original }).firstAmountCentavos).toBeNull();
  });

  it("keeps the company and the end of an edited bill, unless its category changes", () => {
    const original = billSchema.parse({
      ...save(filled).input,
      recurrence: { frequency: "monthly", firstDueOn: "2026-12-28", lastDueOn: "2027-06-28" },
      householdId: "h",
      rev: 1,
      updatedAt: "2026-12-01T00:00:00.000Z",
      deletedAt: null,
    });
    const form = { ...billFormOf(original), name: "Kuryente" };
    expect(save(form, { original }).input).toMatchObject({
      provider: "Meralco",
      recurrence: { lastDueOn: "2027-06-28" },
    });
    expect(save({ ...form, categoryId: "rent" }, { original, providers: [] }).input.provider).toBeNull();
  });
});
