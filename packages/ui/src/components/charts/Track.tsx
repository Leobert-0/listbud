import { cn } from "../../lib/cn";

const fills = { navy: "bg-navy", slate: "bg-slate", danger: "bg-danger" } as const;

/** A part of a whole. The numbers are always beside it in words, so screen readers skip it. */
export function Track({ share, fill = "navy" }: { /** From 0 to 1. */ share: number; fill?: keyof typeof fills }) {
  const width = `${Math.min(1, Math.max(0, share)) * 100}%`;
  return (
    <span aria-hidden className="block h-2 w-full overflow-hidden rounded-full bg-hairline">
      <span className={cn("block h-full rounded-full", share > 0 && "min-w-1", fills[fill])} style={{ width }} />
    </span>
  );
}
