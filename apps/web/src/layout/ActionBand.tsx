import { cn } from "@listbud/ui";
import type { ReactNode } from "react";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";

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
  return (
    <div
      className={cn(
        "sticky bottom-0 z-sticky border-hairline border-t bg-surface px-4",
        keyboardOpen ? "py-2" : "pt-4 pb-[calc(var(--safe-bottom)+16px)]",
      )}
    >
      <div className="mx-auto grid max-w-phone justify-items-center gap-2">
        {children}
        {secondary}
      </div>
    </div>
  );
}
