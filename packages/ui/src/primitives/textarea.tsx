import { cn } from "@listbud/ui/lib/cn";
import type { ComponentProps } from "react";
import { fieldClasses } from "./input";

/** Grows with its text. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(fieldClasses, "field-sizing-content min-h-24 resize-none", className)} />;
}
