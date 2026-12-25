import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";

type Props = {
  /** What happened and what to do, already translated. Never the text of a library's error. */
  message: string;
  onRetry?: () => void;
};

/** Stands where the content would be. */
export function ErrorNote({ message, onRetry }: Props) {
  const { t } = useTranslation("common");
  return (
    <div role="alert" className="grid justify-items-start gap-3 py-12 text-body text-ink">
      <p className="flex gap-2">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
        {message}
      </p>
      {onRetry ? (
        <Button variant="slate" size="sm" onClick={onRetry}>
          {t("action.retry")}
        </Button>
      ) : null}
    </div>
  );
}
