import { Check, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../lib/cn";
import { Drawer, DrawerBody, DrawerContent, DrawerTitle, DrawerTrigger } from "../../primitives/drawer";
import { fieldClasses } from "../../primitives/input";
import type { Choice } from "../chip-group/ChipGroup";

type Props<Value extends string> = {
  label: string;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  options: readonly Choice<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
};

/** What a phone uses in place of a dropdown. */
export function OptionSheet<Value extends string>({ label, placeholder, options, value, onChange }: Props<Value>) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const valueId = useId();
  const current = options.find((option) => option.value === value);

  return (
    <div>
      <span id={labelId} className="mb-1 block text-caption font-medium text-ink">
        {label}
      </span>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger
          aria-labelledby={`${labelId} ${valueId}`}
          className={cn(fieldClasses, "flex items-center justify-between gap-2 text-left")}
        >
          <span id={valueId} className={current ? undefined : "text-mute"}>
            {current?.label ?? placeholder}
          </span>
          <ChevronDown aria-hidden className="size-5 shrink-0 text-mute" />
        </DrawerTrigger>
        <DrawerContent aria-describedby={undefined}>
          <DrawerTitle>{label}</DrawerTitle>
          <DrawerBody>
            <ul className="divide-y divide-hairline">
              {options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    aria-current={option.value === value}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className="flex min-h-14 w-full items-center justify-between gap-3 text-left text-body text-ink focus-visible:-outline-offset-2"
                  >
                    {option.label}
                    {option.value === value ? <Check aria-hidden className="size-5 shrink-0" /> : null}
                  </button>
                </li>
              ))}
            </ul>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
