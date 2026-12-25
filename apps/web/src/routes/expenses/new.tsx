import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireEditor } from "@/lib/requireEditor";
import { NewExpenseScreen } from "@/screens/expenses/ExpenseFormScreen";

/** A photo that was just taken for this expense. */
const searchSchema = z.object({ photo: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/expenses/new")({
  validateSearch: searchSchema,
  beforeLoad: requireEditor,
  component: NewExpenseRoute,
});

function NewExpenseRoute() {
  const { photo } = Route.useSearch();
  return <NewExpenseScreen photo={photo} />;
}
