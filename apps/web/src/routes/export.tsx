import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { ExportScreen } from "@/screens/export/ExportScreen";

export const Route = createFileRoute("/export")({ beforeLoad: requireEditor, component: ExportScreen });
