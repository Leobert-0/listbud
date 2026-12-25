import { createFileRoute } from "@tanstack/react-router";
import { BudgetsScreen } from "@/screens/budgets/BudgetsScreen";
import { reportsSearchSchema } from "@/screens/reports/reportSearch";

export const Route = createFileRoute("/budgets")({ validateSearch: reportsSearchSchema, component: BudgetsRoute });

function BudgetsRoute() {
  return <BudgetsScreen search={Route.useSearch()} />;
}
