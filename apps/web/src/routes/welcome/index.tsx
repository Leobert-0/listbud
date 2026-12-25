import { createFileRoute } from "@tanstack/react-router";
import { requireNotStarted } from "@/lib/requireStarted";
import { WelcomeScreen } from "@/screens/welcome/WelcomeScreen";

export const Route = createFileRoute("/welcome/")({ beforeLoad: requireNotStarted, component: WelcomeScreen });
