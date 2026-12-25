import type { PaymentMethod } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { ChipGroup } from "../chip-group/ChipGroup";

/** Written as an object, so that a new method in the domain does not compile until it is here. */
const order: Record<PaymentMethod, number> = { cash: 0, gcash: 1, maya: 2, bank: 3, card: 4, other: 5 };
const methods = (Object.keys(order) as PaymentMethod[]).sort((a, b) => order[a] - order[b]);

type Props = { label: string; value: PaymentMethod; onChange: (value: PaymentMethod) => void };

export function MethodPicker({ label, value, onChange }: Props) {
  const { t } = useTranslation("common");
  return (
    <ChipGroup
      label={label}
      options={methods.map((method) => ({ value: method, label: t(`method.${method}`) }))}
      value={value}
      onChange={onChange}
    />
  );
}
