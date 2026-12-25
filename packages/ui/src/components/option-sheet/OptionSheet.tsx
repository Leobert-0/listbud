import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../lib/cn";
import { Drawer, DrawerTrigger } from "../../primitives/drawer";
import { fieldClasses } from "../../primitives/input";
import type { Choice } from "../chip-group/ChipGroup";
import { OptionList } from "./OptionList";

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
        <OptionList
          title={label}
          options={options}
          value={value}
          onChoose={(chosen) => {
            onChange(chosen);
            setOpen(false);
          }}
        />
      </Drawer>
    </div>
  );
}
