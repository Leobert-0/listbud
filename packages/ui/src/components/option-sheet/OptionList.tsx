import { Check } from "lucide-react";
import { DrawerBody, DrawerContent, DrawerTitle } from "../../primitives/drawer";
import type { Choice } from "../chip-group/ChipGroup";

type Props<Value extends string> = {
  title: string;
  options: readonly Choice<Value>[];
  value: Value | null;
  onChoose: (value: Value) => void;
};

/** What opens inside a Drawer to choose one of a few things. */
export function OptionList<Value extends string>({ title, options, value, onChoose }: Props<Value>) {
  return (
    <DrawerContent aria-describedby={undefined}>
      <DrawerTitle>{title}</DrawerTitle>
      <DrawerBody>
        <ul className="divide-y divide-hairline">
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                aria-current={option.value === value}
                onClick={() => onChoose(option.value)}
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
  );
}
