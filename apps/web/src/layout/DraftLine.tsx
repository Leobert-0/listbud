import { Button } from "@listbud/ui";
import { useTranslation } from "react-i18next";

/** On top of a form that opened with what was typed before. */
export function DraftLine({ onStartOver }: { onStartOver: () => void }) {
  const { t } = useTranslation("common");
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <p className="text-body">{t("draft.kept")}</p>
      <Button variant="link" size="sm" onClick={onStartOver}>
        {t("draft.startOver")}
      </Button>
    </div>
  );
}
