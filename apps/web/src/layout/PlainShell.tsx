import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** The main button and at most one text button. They stay in reach when the page is longer than the screen. */
  actions?: ReactNode;
};

/** Welcome, sign-in and household setup. No navigation. */
export function PlainShell({ children, actions }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-phone flex-col px-4 pt-[calc(var(--safe-top)+24px)]">
      <div className="grid flex-1 content-start gap-6 pb-6">{children}</div>
      {actions ? (
        <div className="sticky bottom-0 -mx-4 grid justify-items-center gap-2 bg-canvas px-4 pt-4 pb-[calc(var(--safe-bottom)+16px)]">
          {actions}
        </div>
      ) : null}
    </main>
  );
}
