import type { ReactNode } from "react";

/** One sentence that says what will appear here, and one action. On the canvas, with no picture. */
export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3 py-12 text-body text-ink-muted">
      <p>{message}</p>
      {action}
    </div>
  );
}
