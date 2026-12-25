import { cn } from "@listbud/ui/lib/cn";
import type { ComponentProps } from "react";

const block = "animate-shimmer bg-hairline";

type Props = Omit<ComponentProps<"div">, "children"> & {
  /** The size of the real thing, so nothing moves when it arrives. */
  shape: "line" | "row" | "tile" | "chart";
};

/** Hidden from screen readers. The list or card around it carries aria-busy. */
export function Skeleton({ shape, className, ...props }: Props) {
  if (shape === "row") {
    return (
      <div {...props} aria-hidden className={cn("flex min-h-16 items-center gap-3 px-4 py-3", className)}>
        <div className={cn(block, "size-10 shrink-0 rounded-sm")} />
        <div className="grid flex-1 gap-2">
          <div className={cn(block, "h-4 w-1/2 rounded-xs")} />
          <div className={cn(block, "h-3 w-1/3 rounded-xs")} />
        </div>
        <div className={cn(block, "h-4 w-20 rounded-xs")} />
      </div>
    );
  }
  const shapes = {
    line: "h-4 w-full rounded-xs",
    tile: "size-10 rounded-sm",
    chart: "h-40 w-full rounded-sm",
  };
  return <div {...props} aria-hidden className={cn(block, shapes[shape], className)} />;
}
