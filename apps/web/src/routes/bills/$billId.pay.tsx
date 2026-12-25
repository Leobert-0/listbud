import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { billSearchSchema } from "@/screens/bills/billSearch";
import { PayBillScreen } from "@/screens/bills/PayBillScreen";

export const Route = createFileRoute("/bills/$billId/pay")({
  validateSearch: billSearchSchema,
  beforeLoad: requireEditor,
  component: PayBillRoute,
});

function PayBillRoute() {
  const { billId } = Route.useParams();
  const { due } = Route.useSearch();
  return <PayBillScreen billId={billId} due={due} />;
}
