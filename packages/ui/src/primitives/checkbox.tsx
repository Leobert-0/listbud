import { cn } from "@listbud/ui/lib/cn";
import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

/** The box is 24 px. The invisible area around it, counted from inside the border, makes the target 48 px. */
export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      {...props}
      className={cn(
        "relative grid size-6 shrink-0 place-items-center rounded-xs border border-slate-edge bg-surface text-surface after:absolute after:-inset-3.25 data-[state=checked]:border-navy data-[state=checked]:bg-navy aria-invalid:border-danger disabled:opacity-40",
        className,
      )}
    >
      <CheckboxPrimitive.Indicator>
        <Check aria-hidden className="size-5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
