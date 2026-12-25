import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type Props = { as?: "div" | "section" | "article"; className?: string; children: ReactNode };

/** Groups things that belong together. Never inside another card. A group that can be tapped is a ListRow. */
export function Card({ as: Root = "div", className, children }: Props) {
  return <Root className={cn("hl-card", className)}>{children}</Root>;
}
