import { describe, expect, it } from "vitest";
import { mostUsedFirst } from "./mostUsedFirst";

const categories = ["groceries", "health", "transport", "other"].map((id) => ({ id }));
const used = (...ids: string[]) => ids.map((categoryId) => ({ categoryId }));

describe("mostUsedFirst", () => {
  it("puts the most used first, and keeps the order of the rest", () => {
    const sorted = mostUsedFirst(categories, used("other", "transport", "transport", "gone"));
    expect(sorted.map(({ id }) => id)).toEqual(["transport", "other", "groceries", "health"]);
  });
  it("keeps the order for a new household", () => {
    expect(mostUsedFirst(categories, [])).toEqual(categories);
  });
});
