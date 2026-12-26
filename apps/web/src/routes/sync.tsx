import { createFileRoute } from "@tanstack/react-router";
import { SyncScreen } from "@/screens/sync/SyncScreen";

export const Route = createFileRoute("/sync")({ component: SyncScreen });
