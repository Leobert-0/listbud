import { createFileRoute } from "@tanstack/react-router";
import { RemindersScreen } from "@/screens/reminders/RemindersScreen";

export const Route = createFileRoute("/reminders")({ component: RemindersScreen });
