import { beforeAll, describe, expect, it } from "vitest";
import { changeLanguage, initI18n } from "./initI18n";
import { en } from "./resources/en";
import { fil } from "./resources/fil";

type Texts = { readonly [key: string]: string | Texts };

const flatten = (texts: Texts, prefix = ""): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
const variables = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort();

const english = flatten(en);
const filipino = new Map(flatten(fil));

describe("resources", () => {
  it("have the same keys and variables in both languages", () => {
    expect([...filipino.keys()].sort()).toEqual(english.map(([key]) => key).sort());
    for (const [key, text] of english) expect(variables(filipino.get(key) ?? ""), key).toEqual(variables(text));
  });

  it("follow the copy rules: no empty text, no exclamation marks", () => {
    for (const [key, text] of [...english, ...filipino]) expect(text, key).toMatch(/^[^!]+$/);
  });
});

describe("i18next", () => {
  let i18n: Awaited<ReturnType<typeof initI18n>>;
  beforeAll(async () => {
    i18n = await initI18n("en");
  });

  it("switches language without starting again", async () => {
    expect(i18n.t("bills:status.due-soon")).toBe("Due soon");
    await changeLanguage("fil");
    expect(i18n.t("bills:status.due-soon")).toBe("Malapit na");
    await changeLanguage("en");
  });

  it("chooses the plural and fills in amounts", () => {
    expect(i18n.t("day.overdue", { count: 1 })).toBe("1 day overdue");
    expect(i18n.t("day.overdue", { count: 5 })).toBe("5 days overdue");
    expect(i18n.t("bills:amount.left", { amount: "₱500.00" })).toBe("₱500.00 left");
  });

  it("refuses a key that does not exist", () => {
    // @ts-expect-error A missing key is a type error, and this line fails the type check if it is not.
    expect(i18n.t("bills:nope")).toBe("nope");
    // @ts-expect-error So is a missing variable.
    i18n.t("bills:amount.left");
  });
});
