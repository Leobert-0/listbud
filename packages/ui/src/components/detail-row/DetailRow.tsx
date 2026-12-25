import type { ReactNode } from "react";

/** Goes inside a <dl>. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2 text-body">
      <dt className="text-mute">{label}</dt>
      <dd className="wrap-anywhere text-right text-ink">{children}</dd>
    </div>
  );
}
