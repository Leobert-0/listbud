import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { requireEditor } from "@/lib/requireEditor";
import { NotBuiltScreen } from "@/screens/not-built/NotBuilt";

export const Route = createFileRoute("/expenses/$expenseId/edit")({ beforeLoad: requireEditor, component: Screen });

function Screen() {
  const { t } = useTranslation("expenses");
  return <NotBuiltScreen title={t("menu.edit")} />;
}
