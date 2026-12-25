import { createFileRoute } from "@tanstack/react-router";
import { BillDetailScreen } from "@/screens/bills/BillDetailScreen";
import { billSearchSchema } from "@/screens/bills/billSearch";

export const Route = createFileRoute("/bills/$billId/")({ validateSearch: billSearchSchema, component: BillRoute });

function BillRoute() {
  const { billId } = Route.useParams();
  const { due } = Route.useSearch();
  return <BillDetailScreen billId={billId} due={due} />;
}
