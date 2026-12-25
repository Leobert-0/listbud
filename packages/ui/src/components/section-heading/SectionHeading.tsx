import type { ReactNode } from "react";

/** A real h2. There is no small label above it: if the words matter, they go in the title. */
export function SectionHeading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <h2 className="text-heading-md">{title}</h2>
      {action}
    </div>
  );
}
