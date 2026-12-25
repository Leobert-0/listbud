import { createFileRoute } from "@tanstack/react-router";
import { ReceiptViewerScreen } from "@/screens/receipts/ReceiptViewerScreen";

export const Route = createFileRoute("/receipts/$receiptId")({ component: ReceiptRoute });

function ReceiptRoute() {
  const { receiptId } = Route.useParams();
  return <ReceiptViewerScreen key={receiptId} receiptId={receiptId} />;
}
