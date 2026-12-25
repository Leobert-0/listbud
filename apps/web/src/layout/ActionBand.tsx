import type { ReactNode } from "react";

type Props = {
  /** The main button, with w-full. */
  children: ReactNode;
  /** One text button. */
  secondary?: ReactNode;
};

/** Stays at the bottom of a form, within reach of a thumb. */
export function ActionBand({ children, secondary }: Props) {
  return (
    <div className="sticky bottom-0 z-sticky border-hairline border-t bg-surface p-4 pb-[calc(var(--safe-bottom)+16px)]">
      <div className="mx-auto grid max-w-phone justify-items-center gap-2">
        {children}
        {secondary}
      </div>
    </div>
  );
}
