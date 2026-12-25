import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "./button";

const loader = () => document.querySelector(".animate-spin");

describe("Button", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("does not submit a form unless told to", () => {
    render(<Button variant="slate">Cancel</Button>);
    expect(screen.getByRole("button", { name: "Cancel" }).getAttribute("type")).toBe("button");
  });

  it("ignores presses while it loads, and keeps its label and focus", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="primary" onClick={onClick}>
        Save bill
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save bill" });
    button.focus();
    rerender(
      <Button variant="primary" onClick={onClick} loading>
        Save bill
      </Button>,
    );
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Save bill")).toBeTruthy();
  });

  it("does not submit its form a second time while it loads", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button variant="primary" type="submit" loading>
          Save bill
        </Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the loader only after 300 ms, in place of the icon", () => {
    const { rerender } = render(
      <Button variant="slate" icon={<svg data-testid="icon" />} loading>
        Save
      </Button>,
    );
    act(() => vi.advanceTimersByTime(299));
    expect(loader()).toBeNull();
    expect(screen.queryByTestId("icon")).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(loader()).not.toBeNull();
    expect(screen.queryByTestId("icon")).toBeNull();

    rerender(
      <Button variant="slate" icon={<svg data-testid="icon" />}>
        Save
      </Button>,
    );
    expect(loader()).toBeNull();
  });

  it("gives its look to a link, with the icon inside", () => {
    render(
      <Button variant="slate" icon={<svg data-testid="icon" />} asChild>
        <a href="/bills">See all bills</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "See all bills" });
    expect(link.className).toContain("hl-button-slate");
    expect(link.hasAttribute("type")).toBe(false);
    expect(link.contains(screen.getByTestId("icon"))).toBe(true);
  });
});
