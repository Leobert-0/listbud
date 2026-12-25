import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { NotBuiltScreen } from "@/screens/not-built/NotBuilt";

export const Route = createFileRoute("/expenses/$expenseId/")({ component: Screen });

function Screen() {
  const { t } = useTranslation("expenses");
  return <NotBuiltScreen title={t("detail.title")} />;
}
