import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltNote } from "@/screens/not-built/NotBuilt";

export const Route = createFileRoute("/_tabs/receipts/")({ component: NotBuiltNote });
