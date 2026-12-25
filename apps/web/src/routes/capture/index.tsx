import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "@/lib/requireEditor";
import { CaptureScreen } from "@/screens/capture/CaptureScreen";

export const Route = createFileRoute("/capture/")({ beforeLoad: requireEditor, component: CaptureScreen });
