import { type ReactNode, useId } from "react";

/** One card for a list in parts, such as bills by month. Its children are ListGroups. */
export function GroupedList({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-hairline overflow-hidden rounded-lg bg-surface">{children}</div>;
}

type GroupProps = {
  title: ReactNode;
  /** The total of the rows. */
  total?: ReactNode;
  children: ReactNode;
};

/** A real h2 with its rows. Its children are ListRows. */
export function ListGroup({ title, total, children }: GroupProps) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 pt-5 pb-1">
        <h2 id={id} className="text-body-strong">
          {title}
        </h2>
        {total}
      </div>
      <ul aria-labelledby={id} className="divide-y divide-hairline">
        {children}
      </ul>
    </section>
  );
}
