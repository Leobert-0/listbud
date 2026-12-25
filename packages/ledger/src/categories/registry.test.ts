import { builtInCategoryIdSchema } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { categoryIconNames } from "./contract";
import { builtInCategories } from "./registry";

const searchWords = builtInCategories.flatMap(({ id, searchWords: { en, fil } }) =>
  [...new Set([...en, ...fil])].map((word) => ({ id, word })),
);

describe("built-in categories", () => {
  it("has one definition for every ID, in the same order", () => {
    expect(builtInCategories.map(({ id }) => id)).toEqual(builtInCategoryIdSchema.options);
  });
  it("gives every category its own approved icon", () => {
    expect(builtInCategories.map(({ icon }) => icon)).toEqual(categoryIconNames);
  });
  it("names every category through its own translation key", () => {
    for (const { id, nameKey } of builtInCategories) expect(nameKey).toBe(`categories:${id}.name`);
  });
  it("has bill defaults for bills only", () => {
    for (const { kind, bill } of builtInCategories) expect(bill !== undefined).toBe(kind === "bill");
  });
  it("never points one search word at two categories", () => {
    const words = searchWords.map(({ word }) => word);
    expect(words.filter((word, index) => words.indexOf(word) !== index)).toEqual([]);
  });
  it("writes search words in lower case", () => {
    for (const { word } of searchWords) expect(word).toBe(word.toLowerCase());
  });
});
