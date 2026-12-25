import { cn } from "@listbud/ui/lib/cn";
import { Label as LabelPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof LabelPrimitive.Root> & {
  /** The translated word for "optional". */
  optional?: string;
};

export function Label({ optional, className, children, ...props }: Props) {
  return (
    <LabelPrimitive.Root {...props} className={cn("mb-1 block text-caption font-medium text-ink", className)}>
      {children}
      {optional ? (
        <>
          {" "}
          <span className="font-regular text-mute">({optional})</span>
        </>
      ) : null}
    </LabelPrimitive.Root>
  );
}
