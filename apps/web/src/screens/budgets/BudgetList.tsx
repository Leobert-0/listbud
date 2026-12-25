import type { Budget } from "@listbud/domain";
import type { BudgetUse } from "@listbud/ledger";
import { BudgetBar, ListCard } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useBudgetName } from "./useBudgetName";

type Props = { uses: readonly BudgetUse[]; onPress?: (budget: Budget) => void };

/** The bars of a month, on Home, in Reports and in Budgets. */
export function BudgetList({ uses, onPress }: Props) {
  const { t } = useTranslation("budgets");
  const nameOf = useBudgetName();
  return (
    <ListCard label={t("title")}>
      {uses.map(({ budget, ...use }) => (
        <BudgetBar
          key={budget.categoryId ?? "all"}
          {...use}
          name={nameOf(budget.categoryId)}
          limit={budget.amountCentavos}
          {...(onPress && { onPress: () => onPress(budget) })}
        />
      ))}
    </ListCard>
  );
}
