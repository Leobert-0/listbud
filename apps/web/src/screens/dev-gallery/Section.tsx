import type { ReactNode } from "react";

/** One per component. The id is what a link or a screenshot uses. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={title.toLowerCase().replaceAll(" ", "-")} className="grid gap-4">
      <h2 className="text-heading-md">{title}</h2>
      {children}
    </section>
  );
}
