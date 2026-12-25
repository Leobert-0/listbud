import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { ReviewScreen } from "@/screens/capture/ReviewScreen";

export const Route = createFileRoute("/capture/review")({ beforeLoad: requireEditor, component: ReviewScreen });
