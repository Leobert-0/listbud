import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Swap } from "../components/swap/Swap";
import tokens from "../styles/tokens.css?raw";
import { easeOutSoft, transition } from "./motion";
import { useCountingAmount } from "./useCountingAmount";

const root = document.documentElement;

beforeEach(() => {
  // jsdom has no matchMedia.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => {
  cleanup();
  delete root.dataset.reducedMotion;
  vi.unstubAllGlobals();
});

describe("motion constants", () => {
  it("are the same as the CSS tokens", () => {
    for (const [name, { duration }] of Object.entries(transition)) {
      expect(tokens).toContain(`--duration-${name}: ${Math.round(duration * 1000)}ms;`);
    }
    expect(tokens).toContain(`--ease-out-soft: cubic-bezier(${easeOutSoft.join(", ")});`);
  });
});

describe("useCountingAmount", () => {
  const setup = (amount: number) => {
    const seen: number[] = [];
    const hook = renderHook(
      (props: { amount: number }) => {
        const shown = useCountingAmount(props.amount);
        seen.push(shown);
        return shown;
      },
      { initialProps: { amount } },
    );
    return { ...hook, seen };
  };

  it("shows the first amount at once, then counts in whole centavos to the exact amount", async () => {
    const { result, rerender, seen } = setup(1_842_000);
    expect(seen).toEqual([1_842_000]);
    rerender({ amount: 2_087_075 });
    await waitFor(() => expect(result.current).toBe(2_087_075));
    const between = seen.filter((value) => value !== 1_842_000 && value !== 2_087_075);
    expect(between.length).toBeGreaterThan(2);
    expect(seen.every(Number.isInteger)).toBe(true);
    expect(seen).toEqual(seen.toSorted((a, b) => a - b));
  });

  it("ends on the newest amount when it changes on the way", async () => {
    const { result, rerender } = setup(0);
    rerender({ amount: 100_000 });
    await waitFor(() => expect(result.current).toBeGreaterThan(0));
    rerender({ amount: 5_000 });
    await waitFor(() => expect(result.current).toBe(5_000));
  });

  it("changes at once with reduced motion", () => {
    root.dataset.reducedMotion = "true";
    const { rerender, seen } = setup(100);
    rerender({ amount: 90_000 });
    expect(new Set(seen)).toEqual(new Set([100, 90_000]));
  });

  it("follows the setting while the screen is open", async () => {
    const { rerender, seen } = setup(100);
    await act(async () => {
      root.dataset.reducedMotion = "true";
    });
    rerender({ amount: 90_000 });
    expect(new Set(seen)).toEqual(new Set([100, 90_000]));
  });
});

describe("Swap", () => {
  it("replaces the old content and never shows both", async () => {
    const { rerender } = render(<Swap id="overdue">Overdue</Swap>);
    rerender(<Swap id="paid">Paid</Swap>);
    await waitFor(() => expect(screen.queryByText("Paid")).not.toBeNull());
    expect(screen.queryByText("Overdue")).toBeNull();
  });
});
