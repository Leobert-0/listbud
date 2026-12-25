import { type ReactNode, useId } from "react";

/** One card for a list in parts, such as bills by month. Its children are ListGroups. */
export function GroupedList({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-hairline overflow-hidden rounded-lg bg-surface">{children}</div>;
}

/** A real h2 with its rows. Its children are ListRows. */
export function ListGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="px-4 pt-5 pb-1 text-body-strong">
        {title}
      </h2>
      <ul aria-labelledby={id} className="divide-y divide-hairline">
        {children}
      </ul>
    </section>
  );
}
