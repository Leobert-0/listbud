import { Check } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "../../lib/cn";

/** The space beside the first and the last chip. */
const EDGE_PX = 16;

export type Choice<Value extends string> = { value: Value; label: string };

type Shared<Value extends string> = {
  /** The question that the chips answer. */
  label: string;
  hideLabel?: boolean;
  options: readonly Choice<Value>[];
  /** wrap shows every chip. scroll keeps one row, for filters. */
  layout?: "wrap" | "scroll";
  /** The id of an error or a helper text. */
  describedBy?: string | undefined;
  /** Another control at the end, such as "All categories". */
  children?: ReactNode;
};
type Single<Value extends string> = { multiple?: false; value: Value | null; onChange: (value: Value) => void };
type Multiple<Value extends string> = {
  multiple: true;
  value: readonly Value[];
  onChange: (value: Value[]) => void;
};

/** One choice (radio buttons) or several (checkboxes). The arrow keys and screen readers work as usual. */
export function ChipGroup<Value extends string>(props: Shared<Value> & (Single<Value> | Multiple<Value>)) {
  const { label, hideLabel = false, options, layout = "wrap", describedBy, children } = props;
  const name = useId();
  const row = useRef<HTMLDivElement>(null);
  const chosen = props.multiple ? props.value.join() : props.value;

  // A chosen filter must be readable, also when the screen opens with one that is past the edge.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each choice
  useEffect(() => {
    const chip = layout === "scroll" ? row.current?.querySelector("label:has(input:checked)") : null;
    if (!row.current || !chip) return;
    const edge = row.current.getBoundingClientRect();
    const { left, right } = chip.getBoundingClientRect();
    if (right > edge.right - EDGE_PX) row.current.scrollLeft += right - edge.right + EDGE_PX;
    else if (left < edge.left + EDGE_PX) row.current.scrollLeft += left - edge.left - EDGE_PX;
  }, [layout, chosen]);

  const isOn = (value: Value) => (props.multiple ? props.value.includes(value) : props.value === value);
  const choose = (value: Value) => {
    if (!props.multiple) return props.onChange(value);
    // In the order of the options, not the order of the taps.
    const next = options.map((option) => option.value).filter((item) => (item === value ? !isOn(item) : isOn(item)));
    props.onChange(next);
  };

  return (
    <fieldset aria-describedby={describedBy} className="min-w-0">
      <legend className={hideLabel ? "sr-only" : "mb-2 text-caption font-medium text-ink"}>{label}</legend>
      <div ref={row} className={cn("flex gap-2", layout === "wrap" ? "flex-wrap" : "-mx-4 overflow-x-auto px-4 py-1")}>
        {options.map((option) => (
          <ChoiceChip
            key={option.value}
            type={props.multiple ? "checkbox" : "radio"}
            name={name}
            checked={isOn(option.value)}
            onChange={() => choose(option.value)}
          >
            {option.label}
          </ChoiceChip>
        ))}
        {children}
      </div>
    </fieldset>
  );
}

const chipClasses = (chosen: boolean) =>
  cn(
    "inline-flex min-h-12 shrink-0 select-none items-center gap-2 rounded-full border px-4 text-body transition-colors duration-fast",
    chosen ? "border-navy bg-navy text-surface" : "border-slate-edge bg-surface text-ink",
  );

type ChipButtonProps = Omit<ComponentProps<"button">, "type" | "ref"> & {
  /** Its label is the choice then, such as "Groceries" in place of "Category". */
  chosen: boolean;
};

/** A chip that opens a sheet with more choices. Goes at the end of a ChipGroup. */
export function ChipButton({ chosen, className, children, ...props }: ChipButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  // The new choice must be readable when the sheet has closed. jsdom cannot scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each choice
  useEffect(() => {
    if (chosen) button.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [chosen, children]);
  return (
    <button {...props} ref={button} type="button" className={cn(chipClasses(chosen), "scroll-mx-4", className)}>
      {chosen ? <Check aria-hidden className="size-5 shrink-0" /> : null}
      {children}
    </button>
  );
}

type ChipProps = {
  type: "checkbox" | "radio";
  name: string;
  checked: boolean;
  onChange: () => void;
  children: string;
};

function ChoiceChip({ type, name, checked, onChange, children }: ChipProps) {
  return (
    <label
      className={cn(
        "relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-ink has-focus-visible:outline-offset-2",
        chipClasses(checked),
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {checked ? <Check aria-hidden className="size-5 shrink-0" /> : null}
      {children}
    </label>
  );
}
