import type { AppError } from "@listbud/domain";
import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Why the whole form could not be sent. The fields keep what was typed. */
export function FormError({ error }: { error: AppError | null }) {
  const { t } = useTranslation(["common", "errors"]);
  return (
    <div role="alert">
      {error ? (
        <p className="flex items-center gap-2 text-body text-danger">
          <TriangleAlert aria-hidden className="size-5 shrink-0" />
          {t(error.messageKey)}
        </p>
      ) : null}
    </div>
  );
}
