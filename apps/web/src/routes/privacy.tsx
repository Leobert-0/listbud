import { createFileRoute } from "@tanstack/react-router";
import { PrivacyScreen } from "@/screens/privacy/PrivacyScreen";

export const Route = createFileRoute("/privacy")({ component: PrivacyScreen });
