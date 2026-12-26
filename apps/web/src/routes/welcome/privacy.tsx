import { createFileRoute } from "@tanstack/react-router";
import { PrivacyScreen } from "@/screens/privacy/PrivacyScreen";

/** The same notice, for somebody who has no household yet. */
export const Route = createFileRoute("/welcome/privacy")({ component: PrivacyScreen });
