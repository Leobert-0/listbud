import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { NotBuiltScreen } from "@/screens/not-built/NotBuilt";

export const Route = createFileRoute("/settings")({ component: Screen });

function Screen() {
  const { t } = useTranslation("settings");
  return <NotBuiltScreen title={t("title")} />;
}
