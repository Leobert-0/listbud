import type { Centavos, LocalDate } from "@listbud/domain";
import type { ComponentProps } from "react";
import { CategoryTile } from "../category-tile/CategoryTile";
import { DateText } from "../date-text/DateText";
import { ListRow } from "../list/ListRow";
import { Money } from "../money/Money";

type Props = {
  /** Empty when nobody typed it. The category is the title then. */
  merchant: string;
  category: ComponentProps<typeof CategoryTile>["category"] & { name: string };
  spentOn: LocalDate;
  today: LocalDate;
  amount: Centavos;
  onPress?: () => void;
};

export function ExpenseRow({ merchant, category, spentOn, today, amount, onPress }: Props) {
  return (
    <ListRow
      leading={<CategoryTile category={category} />}
      title={merchant || category.name}
      subtitle={
        <>
          {merchant ? `${category.name}, ` : null}
          <DateText date={spentOn} today={today} />
        </>
      }
      trailing={<Money size="row" amount={amount} />}
      {...(onPress && { onPress })}
    />
  );
}
