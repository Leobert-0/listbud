import { cn } from "@listbud/ui";
import type { ReactNode } from "react";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useSlot } from "./slot";

type Props = {
  /** The main button, with w-full. */
  children: ReactNode;
  /** One text button. */
  secondary?: ReactNode;
};

/** Stays at the bottom of a form, within reach of a thumb. */
export function ActionBand({ children, secondary }: Props) {
  // Every line counts on a small phone with the keyboard open.
  const keyboardOpen = useKeyboardOpen();
  const slot = useSlot();
  const isPage = slot === "page" || slot === "top-page";
  return (
    <div
      className={cn(
        "sticky bottom-0 z-sticky border-hairline border-t bg-surface",
        // In the content of the wide layout it starts where the form starts.
        isPage ? "px-8 xl:px-16" : "px-4",
        keyboardOpen ? "py-2" : "pt-4 pb-[calc(var(--safe-bottom)+16px)]",
      )}
    >
      <div className={cn("grid justify-items-center gap-2", isPage ? "max-w-168" : "mx-auto max-w-phone")}>
        {children}
        {secondary}
      </div>
    </div>
  );
}
