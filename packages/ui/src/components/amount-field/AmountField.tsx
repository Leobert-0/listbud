import type { Centavos } from "@listbud/domain";
import { useState } from "react";
import { cn } from "../../lib/cn";
import { type DomainHelpers, useDomainHelpers } from "../../lib/domainHelpers";
import { fieldClasses } from "../../primitives/input";
import { Field } from "../field/Field";

type Props = {
  label: string;
  /** Null while the text is not an amount yet. */
  value: Centavos | null;
  onChange: (value: Centavos | null) => void;
  onBlur?: () => void;
  optional?: boolean;
  helper?: string | undefined;
  error?: string | undefined;
  /** The keypad is ready as soon as the form opens. */
  autoFocus?: boolean;
  /** The size of other fields, without a label, for a row of a table. */
  inRow?: boolean;
  /** The ID of a form that this is not inside of. */
  form?: string;
};

/** Accepts digits, commas and one point. It tidies the text when the person leaves, not while they type. */
export function AmountField({
  label,
  value,
  onChange,
  onBlur,
  autoFocus = false,
  inRow = false,
  form,
  ...field
}: Props) {
  const { formatPesos, parsePesos } = useDomainHelpers();
  const [text, setText] = useState(() => tidy(value, formatPesos));

  // The form changed the amount, for example "Pay the whole balance" or a cleared form.
  if (parsePesos(text) !== value) setText(tidy(value, formatPesos));

  const type = (typed: string) => {
    const cleaned = typed.replace(/[₱\s]/g, "");
    if (!/^[\d,]*\.?\d{0,2}$/.test(cleaned)) return;
    setText(cleaned);
    onChange(parsePesos(cleaned));
  };

  return (
    <Field label={label} hideLabel={inRow} {...field}>
      {(control) => (
        <div
          className={
            inRow
              ? cn(fieldClasses, "flex items-center gap-1 py-0 has-aria-invalid:border-danger")
              : "relative flex items-baseline gap-1 border-b border-slate-edge font-display text-stat-phone text-ink after:absolute after:inset-x-0 after:-bottom-px after:hidden after:h-0.5 after:bg-ink has-aria-invalid:border-danger has-aria-invalid:after:bg-danger has-focus-visible:after:block"
          }
        >
          <span aria-hidden>₱</span>
          <input
            {...control}
            type="text"
            form={form}
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="next"
            placeholder="0.00"
            // biome-ignore lint/a11y/noAutofocus: The amount is the first thing to enter (Quick Entry Rules).
            autoFocus={autoFocus}
            value={text}
            onChange={(event) => type(event.target.value)}
            onBlur={() => {
              if (value !== null) setText(tidy(value, formatPesos));
              onBlur?.();
            }}
            className={cn(
              "w-full min-w-0 border-0 bg-transparent tabular placeholder:text-mute",
              inRow ? "self-stretch text-right" : "font-display text-stat-phone text-ink outline-none",
            )}
          />
        </div>
      )}
    </Field>
  );
}

/** "2,450.75", because the peso sign stands before the field. */
function tidy(value: Centavos | null, formatPesos: DomainHelpers["formatPesos"]): string {
  return value === null ? "" : formatPesos(value).replace("₱", "");
}
