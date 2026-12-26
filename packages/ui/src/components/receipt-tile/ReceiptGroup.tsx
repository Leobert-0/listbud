import { type ReactNode, useId } from "react";

/** A month of receipts, on the canvas. Its children are ReceiptTiles: three across on a phone, and more where there is room. */
export function ReceiptGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="text-body-strong">
        {title}
      </h2>
      <ul
        aria-labelledby={id}
        className="grid grid-cols-3 gap-x-3 gap-y-6 @min-[36rem]:grid-cols-5 @min-[36rem]:gap-x-4 @min-[60rem]:grid-cols-6"
      >
        {children}
      </ul>
    </section>
  );
}
