import { createFileRoute } from "@tanstack/react-router";
import { BillsScreen } from "@/screens/bills/BillsScreen";
import { billsSearchSchema } from "@/screens/bills/billFilter";

export const Route = createFileRoute("/_tabs/bills/")({ validateSearch: billsSearchSchema, component: BillsScreen });
