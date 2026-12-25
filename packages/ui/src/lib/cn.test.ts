import { describe, expect, it } from "vitest";
import tokens from "../styles/tokens.css?raw";
import { cn } from "./cn";

const textSizes = [...tokens.matchAll(/^\s*--text-([a-z]+(?:-[a-z]+)*):/gm)].map(([, name]) => `text-${name}`);

describe("cn", () => {
  it("finds the text sizes in tokens.css", () => expect(textSizes).toContain("text-stat-phone"));

  it.each(textSizes)("keeps %s next to a text colour, and lets a later size replace it", (size) => {
    expect(cn(size, "text-ink")).toBe(`${size} text-ink`);
    expect(cn(size, "text-[1px]")).toBe("text-[1px]");
  });

  it("keeps the last of two colours, radii or shadows", () => {
    expect(cn("bg-surface rounded-sm shadow-none", "bg-navy rounded-lg shadow-float")).toBe(
      "bg-navy rounded-lg shadow-float",
    );
  });

  it("skips what is false", () => expect(cn("p-4", false, undefined)).toBe("p-4"));
});
