import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { CategoriesScreen } from "@/screens/settings/CategoriesScreen";

export const Route = createFileRoute("/categories")({ beforeLoad: requireEditor, component: CategoriesScreen });
