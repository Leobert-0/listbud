import { createFileRoute } from "@tanstack/react-router";
import { AskScreen } from "@/screens/ask/AskScreen";

export const Route = createFileRoute("/ask")({ component: AskScreen });
