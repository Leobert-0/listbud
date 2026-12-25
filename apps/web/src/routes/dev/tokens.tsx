import { createFileRoute } from "@tanstack/react-router";
import { requireDevScreens } from "@/lib/requireDevScreens";
import { TokensScreen } from "@/screens/dev-tokens/TokensScreen";

export const Route = createFileRoute("/dev/tokens")({
  beforeLoad: requireDevScreens,
  component: TokensScreen,
});
