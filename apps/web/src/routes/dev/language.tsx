import { createFileRoute } from "@tanstack/react-router";
import { requireDevScreens } from "@/lib/requireDevScreens";
import { LanguageScreen } from "@/screens/dev-language/LanguageScreen";

export const Route = createFileRoute("/dev/language")({
  beforeLoad: requireDevScreens,
  component: LanguageScreen,
});
