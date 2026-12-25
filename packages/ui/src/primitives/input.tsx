import { cn } from "@listbud/ui/lib/cn";
import type { ComponentProps, ReactNode } from "react";

/** Shared with Textarea and SelectTrigger. */
export const fieldClasses =
  "w-full min-h-12 rounded-sm border border-slate-edge bg-surface px-3 py-2 text-body text-ink placeholder:text-mute aria-invalid:border-danger disabled:border-hairline disabled:bg-canvas disabled:text-mute";

type Props = ComponentProps<"input"> & {
  /** Decoration at the start of the field. The label still says what the field is. */
  icon?: ReactNode;
};

export function Input({ icon, className, ...props }: Props) {
  const input = <input {...props} className={cn(fieldClasses, icon && "pl-11", className)} />;
  if (!icon) return input;
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-mute [&_svg]:size-5"
      >
        {icon}
      </span>
      {input}
    </div>
  );
}
