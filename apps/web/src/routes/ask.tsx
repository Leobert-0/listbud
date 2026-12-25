import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { NotBuiltScreen } from "@/screens/not-built/NotBuilt";

export const Route = createFileRoute("/ask")({ component: Screen });

function Screen() {
  const { t } = useTranslation("ask");
  return <NotBuiltScreen title={t("title")} />;
}
