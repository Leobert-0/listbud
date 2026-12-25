import { createFileRoute } from "@tanstack/react-router";
import { ReceiptsScreen } from "@/screens/receipts/ReceiptsScreen";
import { receiptsSearchSchema } from "@/screens/receipts/receiptFilter";

export const Route = createFileRoute("/_tabs/receipts/")({
  validateSearch: receiptsSearchSchema,
  component: ReceiptsScreen,
});
