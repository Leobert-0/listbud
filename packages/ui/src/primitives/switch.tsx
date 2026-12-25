import { cn } from "@listbud/ui/lib/cn";
import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

/** Changes at once, without a Save button. Use a checkbox inside a form that is saved. */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      {...props}
      className={cn(
        "group relative h-8 w-13 shrink-0 rounded-full border border-slate-edge bg-surface p-0.75 transition-colors duration-fast after:absolute after:-inset-y-2.25 after:inset-x-0 data-[state=checked]:border-navy data-[state=checked]:bg-navy disabled:opacity-40",
        className,
      )}
    >
      <SwitchPrimitive.Thumb className="block size-6 rounded-full bg-slate-edge transition-transform duration-fast ease-out-soft data-[state=checked]:translate-x-5 data-[state=checked]:bg-surface" />
    </SwitchPrimitive.Root>
  );
}
