import { EmptyState } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";

/** Stands in for a screen that a later item builds. */
export function NotBuiltNote() {
  const { t } = useTranslation("common");
  return <EmptyState message={t("notBuilt")} />;
}

export function NotBuiltScreen({ title }: { title: string }) {
  return (
    <StackShell title={title}>
      <NotBuiltNote />
    </StackShell>
  );
}
