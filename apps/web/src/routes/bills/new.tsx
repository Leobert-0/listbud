import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { NewBillScreen } from "@/screens/bills/BillFormScreen";

export const Route = createFileRoute("/bills/new")({ beforeLoad: requireEditor, component: NewBillScreen });
