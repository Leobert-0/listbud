import { createFileRoute } from "@tanstack/react-router";
import { ExpensesScreen } from "@/screens/expenses/ExpensesScreen";
import { expensesSearchSchema } from "@/screens/expenses/expenseFilter";

export const Route = createFileRoute("/_tabs/expenses/")({
  validateSearch: expensesSearchSchema,
  component: ExpensesScreen,
});
