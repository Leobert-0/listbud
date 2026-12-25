import { createFileRoute } from "@tanstack/react-router";
import { ExpenseDetailScreen } from "@/screens/expenses/ExpenseDetailScreen";

export const Route = createFileRoute("/expenses/$expenseId/")({ component: ExpenseRoute });

function ExpenseRoute() {
  const { expenseId } = Route.useParams();
  return <ExpenseDetailScreen expenseId={expenseId} />;
}
