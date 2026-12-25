import type { ReactNode } from "react";

/** One per component. The id is what a link or a screenshot uses. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={title.toLowerCase().replaceAll(" ", "-")} className="grid gap-4">
      <h3 className="text-heading-md">{title}</h3>
      {children}
    </section>
  );
}
