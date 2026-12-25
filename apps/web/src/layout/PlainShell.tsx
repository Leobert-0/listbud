import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** The main button and at most one text button. */
  actions?: ReactNode;
};

/** Welcome, sign-in and household setup. No navigation. */
export function PlainShell({ children, actions }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-phone flex-col px-4 pt-[calc(var(--safe-top)+24px)] pb-[calc(var(--safe-bottom)+16px)]">
      <main className="grid flex-1 content-start gap-6">{children}</main>
      {actions ? <div className="grid justify-items-center gap-2 pt-6">{actions}</div> : null}
    </div>
  );
}
