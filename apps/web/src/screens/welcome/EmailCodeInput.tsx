import { Input } from "@listbud/ui";
import type { ComponentProps } from "react";

/** Android offers the code from the email above the keyboard. */
export function EmailCodeInput(props: ComponentProps<typeof Input>) {
  return <Input {...props} className="font-mono" inputMode="numeric" autoComplete="one-time-code" />;
}
