import { EmptyState } from "@listbud/ui";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";

/** Stands in for a screen that a later item builds. */
export function NotBuiltNote() {
  const { t } = useTranslation("common");
  return <EmptyState message={t("notBuilt")} />;
}

export function NotBuiltScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <StackShell title={title}>
      <NotBuiltNote />
      {children}
    </StackShell>
  );
}
