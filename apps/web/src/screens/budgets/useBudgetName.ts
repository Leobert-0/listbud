import { useTranslation } from "react-i18next";
import { useCategoryLookup } from "@/lib/queries";

/** The category, or "All spending". */
export function useBudgetName(): (categoryId: string | null) => string {
  const { t } = useTranslation("budgets");
  const categoryOf = useCategoryLookup();
  return (categoryId) => (categoryId === null ? t("all") : categoryOf(categoryId).name);
}
