import { describe, expect, it } from "vitest";
import { centavosSchema, formatPesos, formatPesosShort, parsePesos, splitPesos, sumCentavos } from "./money";

describe("parsePesos", () => {
  it.each([
    ["2450.75", 245075],
    ["₱2,450.75", 245075],
    [" 1 000 ", 100000],
    ["0.05", 5],
    ["12.5", 1250],
    ["0", 0],
    ["999999999.99", 99999999999],
  ])("reads %s", (text, centavos) => expect(parsePesos(text)).toBe(centavos));

  it.each(["", "₱", "-5", "1.234", "1.2.3", "abc", "1e3", ".50", "1234567890"])("refuses %j", (text) => {
    expect(parsePesos(text)).toBeNull();
  });

  it("is the opposite of formatPesos for every last digit", () => {
    for (let amount = 0; amount < 30_000; amount += 1) expect(parsePesos(formatPesos(amount))).toBe(amount);
    for (let amount = 7; amount < 99_999_999_999; amount = amount * 3 + 1) {
      expect(parsePesos(formatPesos(amount))).toBe(amount);
    }
  });
});

describe("centavos", () => {
  it("are whole and never negative", () => {
    expect(centavosSchema.safeParse(10.5).success).toBe(false);
    expect(centavosSchema.safeParse(-1).success).toBe(false);
  });
  it("format with a peso sign and two decimals", () => expect(formatPesos(245075)).toBe("₱2,450.75"));
  it("add without losing a centavo", () => {
    expect(sumCentavos([10, 20])).toBe(30);
    expect(sumCentavos([])).toBe(0);
  });
});

describe("display helpers", () => {
  it("shortens an amount for a chart label", () => {
    expect(formatPesosShort(18_420_00)).toBe("₱18.4k");
    expect(formatPesosShort(950_00)).toBe("₱950");
    expect(formatPesosShort(20_000_00)).toBe("₱20k");
    expect(formatPesosShort(0)).toBe("₱0");
  });

  it("splits an amount into the two parts that are read aloud", () => {
    expect(splitPesos(245075)).toEqual({ pesos: 2450, centavos: 75 });
    expect(splitPesos(5)).toEqual({ pesos: 0, centavos: 5 });
  });
});
