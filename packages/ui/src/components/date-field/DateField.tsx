import type { LocalDate } from "@listbud/domain";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { Input } from "../../primitives/input";
import { ChipGroup } from "../chip-group/ChipGroup";
import { FieldMessage } from "../field/Field";

/** A keyboard gives "0002-12-10" after the first digit of the year. */
const EARLIEST = "1900-01-01";

type Props = {
  label: string;
  /** Null when nothing is chosen yet. */
  value: LocalDate | null;
  today: LocalDate;
  onChange: (value: LocalDate) => void;
  /** Off for a date that is mostly in the future, such as a first due date. */
  quickDays?: boolean;
  /** Only the field, without the label, for a row of a table. */
  inRow?: boolean;
  /** The ID of a form that this is not inside of. */
  form?: string;
  min?: LocalDate;
  max?: LocalDate;
  helper?: string | undefined;
  error?: string | undefined;
};

/** Today and Yesterday, and the phone's own date picker. */
export function DateField({
  label,
  value,
  today,
  onChange,
  inRow = false,
  form,
  quickDays = !inRow,
  min,
  max,
  helper,
  error,
}: Props) {
  const { t } = useTranslation("common");
  const { addDays } = useDomainHelpers();
  const messageId = useId();
  // What the picker shows while a date is being typed. Null when it shows the value.
  const [typed, setTyped] = useState<string | null>(null);
  const type = (date: string) => {
    const finished = date >= EARLIEST;
    setTyped(finished ? null : date);
    if (finished) onChange(date);
  };
  const picker = (
    <Input
      type="date"
      form={form}
      aria-label={quickDays ? t("form.chooseDate") : label}
      aria-invalid={Boolean(error)}
      aria-describedby={error || helper ? messageId : undefined}
      value={typed ?? value ?? ""}
      min={min}
      max={max}
      onChange={(event) => type(event.target.value)}
      // An unfinished date goes back to the last real one.
      onBlur={() => setTyped(null)}
      className={inRow ? "min-w-36 tabular" : "w-auto min-w-40 rounded-full px-4 tabular"}
    />
  );

  return (
    <div>
      {quickDays ? (
        <ChipGroup
          label={label}
          options={[
            { value: today, label: t("day.today") },
            { value: addDays(today, -1), label: t("day.yesterday") },
          ]}
          value={value}
          onChange={onChange}
        >
          {picker}
        </ChipGroup>
      ) : (
        <>
          {inRow ? null : (
            <span aria-hidden className="mb-1 block text-caption font-medium text-ink">
              {label}
            </span>
          )}
          {picker}
        </>
      )}
      <FieldMessage id={messageId} helper={helper} error={error} />
    </div>
  );
}
