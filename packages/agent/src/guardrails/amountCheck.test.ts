import { describe, expect, it } from "vitest";
import { amountsAreGrounded, amountsFound, amountsIn, namesFound, typedAmounts, withoutNames } from "./amountCheck";

describe("amountsAreGrounded", () => {
  const allowed = new Set([2450_75, 1699_00]);
  it.each([
    "Electricity is ₱2,450.75.",
    "₱ 2,450.75 at P1699, or PHP 1,699.00",
    "1,699 pesos ang internet",
    "Nothing is due until Dec 28, 2026.",
    "It is 5 days overdue, and 211 kWh was used.",
    "Room 12, VIP 3, at 9:00",
  ])("lets through: %s", (text) => {
    expect(amountsAreGrounded(text, allowed)).toBe(true);
  });

  it.each([
    "You still owe ₱4,149.75.",
    "₱2,450.75 and ₱5 more",
    "P2450",
    "php 2,451",
    "about 2,500 pesos",
    "mga 2500 piso",
    "It is 2,500 in all",
    "It is 12.50",
    "₱2.4k",
    "₱2,450.755",
  ])("stops: %s", (text) => {
    expect(amountsAreGrounded(text, allowed)).toBe(false);
  });
});

it("reads the amounts of a text, with null for what is no amount", () => {
  expect(amountsIn("₱1,699.00 at 300 pesos, hindi ₱1.234")).toEqual([1699_00, 300_00, null]);
});

it("takes every number that was typed, with or without a sign", () => {
  expect(typedAmounts("I have a bill of 2,450 due on the 28th")).toEqual([2450_00, 28_00]);
});

it("finds the amounts of a lookup and its names, but not its counts and IDs", () => {
  const result = {
    count: 3,
    leftCentavos: 500_00,
    rows: [{ id: "P12_2026", merchant: "₱99 Store", amountCentavos: 1_00, paidCentavos: null, receiptIds: ["P7"] }],
  };
  expect(amountsFound(result)).toEqual([500_00, 1_00]);
  expect(namesFound(result)).toEqual(["₱99 Store"]);
  expect(withoutNames("₱5.00 at ₱99 Store", namesFound(result)).trim()).toBe("₱5.00 at");
});
