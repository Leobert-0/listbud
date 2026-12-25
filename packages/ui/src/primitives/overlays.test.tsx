import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./button";
import { Dialog, DialogActions, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "./dialog";

afterEach(cleanup);

function RemovePerson({ tone }: { tone: "default" | "danger" }) {
  return (
    <Dialog>
      <DialogTrigger>Remove Marco</DialogTrigger>
      <DialogContent tone={tone} aria-describedby={undefined}>
        <DialogTitle>Remove Marco?</DialogTitle>
        <DialogActions>
          <Button variant="danger">Remove</Button>
          <DialogClose>Cancel</DialogClose>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("moves focus in, closes with Escape and gives focus back", async () => {
    const user = userEvent.setup();
    render(<RemovePerson tone="default" />);
    const trigger = screen.getByRole("button", { name: "Remove Marco" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Remove Marco?" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes a default dialog with a tap outside, but not a danger one", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const outside = () => document.querySelector(".fixed.inset-0") as HTMLElement;

    const { unmount } = render(<RemovePerson tone="default" />);
    await user.click(screen.getByRole("button", { name: "Remove Marco" }));
    await user.click(outside());
    expect(screen.queryByRole("dialog")).toBeNull();
    unmount();

    render(<RemovePerson tone="danger" />);
    await user.click(screen.getByRole("button", { name: "Remove Marco" }));
    expect(document.activeElement).toBe(screen.getByRole("alertdialog"));
    await user.click(outside());
    expect(screen.getByRole("alertdialog", { name: "Remove Marco?" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
