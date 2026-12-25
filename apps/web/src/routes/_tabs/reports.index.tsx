import { createFileRoute } from "@tanstack/react-router";
import { ReportsScreen } from "@/screens/reports/ReportsScreen";
import { reportsSearchSchema } from "@/screens/reports/reportSearch";

export const Route = createFileRoute("/_tabs/reports/")({
  validateSearch: reportsSearchSchema,
  component: ReportsScreen,
});
