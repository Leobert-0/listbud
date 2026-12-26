import { Button } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useGoBack } from "@/lib/useGoBack";

export function BackButton() {
  const { t } = useTranslation("common");
  const goBack = useGoBack();
  return (
    <Button variant="link" onClick={() => goBack()}>
      {t("action.back")}
    </Button>
  );
}
