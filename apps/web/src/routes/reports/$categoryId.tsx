import { createFileRoute } from "@tanstack/react-router";
import { CategoryTrendScreen } from "@/screens/reports/CategoryTrendScreen";
import { trendSearchSchema } from "@/screens/reports/reportSearch";

export const Route = createFileRoute("/reports/$categoryId")({
  validateSearch: trendSearchSchema,
  component: CategoryRoute,
});

function CategoryRoute() {
  const { categoryId } = Route.useParams();
  return <CategoryTrendScreen categoryId={categoryId} search={Route.useSearch()} />;
}
