/** A small label that gives information, such as "Sample data". It cannot be tapped. */
export function LabelBadge({ children }: { children: string }) {
  return (
    <span className="inline-flex h-5 items-center whitespace-nowrap rounded-full bg-badge-blue px-2 text-badge text-badge-blue-ink">
      {children}
    </span>
  );
}
