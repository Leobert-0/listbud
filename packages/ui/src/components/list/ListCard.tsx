import type { ReactNode } from "react";

/** One card for the whole list. Its children are ListRows. */
export function ListCard({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="divide-y divide-hairline overflow-hidden rounded-lg bg-surface">
      {children}
    </ul>
  );
}
