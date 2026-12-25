import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ReactElement } from "react";

type Props = {
  /** Never the only source of a fact: a phone has no hover. */
  text: string;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactElement;
};

/** Wide screens only. */
export function Tooltip({ text, side = "top", children }: Props) {
  return (
    <TooltipPrimitive.Provider delayDuration={300}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className="z-dialog max-w-xs rounded-xs bg-navy px-3 py-2 text-caption text-on-dark"
          >
            {text}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
