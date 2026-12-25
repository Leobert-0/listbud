import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { EditBillScreen } from "@/screens/bills/BillFormScreen";

export const Route = createFileRoute("/bills/$billId/edit")({ beforeLoad: requireEditor, component: EditBillRoute });

function EditBillRoute() {
  const { billId } = Route.useParams();
  return <EditBillScreen billId={billId} />;
}
