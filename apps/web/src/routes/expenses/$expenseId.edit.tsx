import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { EditExpenseScreen } from "@/screens/expenses/ExpenseFormScreen";

export const Route = createFileRoute("/expenses/$expenseId/edit")({
  beforeLoad: requireEditor,
  component: EditExpenseRoute,
});

function EditExpenseRoute() {
  const { expenseId } = Route.useParams();
  return <EditExpenseScreen expenseId={expenseId} />;
}
