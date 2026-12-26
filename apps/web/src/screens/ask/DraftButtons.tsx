import type { AppError } from "@listbud/domain";
import { Button } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";

type Props = { label: string; isLatest: boolean; isSaving: boolean; error: AppError | null; onDiscard: () => void };

export function DraftButtons({ label, isLatest, isSaving, error, onDiscard }: Props) {
  const { t } = useTranslation("ask");
  return (
    <div className="grid justify-items-center gap-2">
      <FormError error={error} />
      <Button type="submit" variant={isLatest ? "primary" : "slate"} loading={isSaving} className="w-full">
        {label}
      </Button>
      <Button variant="link" onClick={onDiscard} disabled={isSaving}>
        {t("draft.discard")}
      </Button>
    </div>
  );
}
