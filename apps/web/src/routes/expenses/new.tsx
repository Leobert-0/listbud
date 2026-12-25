import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { NewExpenseScreen } from "@/screens/expenses/ExpenseFormScreen";

export const Route = createFileRoute("/expenses/new")({ beforeLoad: requireEditor, component: NewExpenseScreen });
