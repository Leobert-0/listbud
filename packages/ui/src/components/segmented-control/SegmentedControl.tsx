import { useId } from "react";
import { cn } from "../../lib/cn";
import type { Choice } from "../chip-group/ChipGroup";

type Props<Value extends string> = {
  label: string;
  hideLabel?: boolean;
  /** Two or three. For more, use ChipGroup. */
  options: readonly Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
};

export function SegmentedControl<Value extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
}: Props<Value>) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? "sr-only" : "mb-2 text-caption font-medium text-ink"}>{label}</legend>
      <div className="flex gap-1 rounded-full bg-slate p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative grid min-h-12 flex-1 cursor-pointer select-none place-items-center rounded-full px-4 text-center text-button-sm transition-colors duration-fast has-focus-visible:outline-2 has-focus-visible:outline-primary-glow",
              option.value === value ? "bg-surface text-ink" : "text-surface",
            )}
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
