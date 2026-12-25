import { Navigate } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { type CaptureDraft, useCapture } from "@/providers/CaptureProvider";

/** M-13 */
export function ReviewScreen() {
  const { t } = useTranslation("receipts");
  const { draft } = useCapture();
  // After a reload the photo is gone, and there is nothing to look at.
  if (!draft) return <Navigate to="/capture" replace />;
  return <PhotoShell title={t("review.title")} photo={<DraftImage draft={draft} />} controls={null} />;
}

function DraftImage({ draft }: { draft: CaptureDraft }) {
  const { t } = useTranslation("receipts");
  const { send } = useCapture();
  const url = useObjectUrl(draft.blob);
  if (draft.blob.type === "application/pdf") {
    return (
      <p className="grid justify-items-center gap-3 text-body text-on-dark">
        <FileText aria-hidden className="size-12" />
        {t("review.pdf", { size: Math.ceil(draft.blob.size / 1024) })}
      </p>
    );
  }
  return url ? (
    <img
      src={url}
      alt={t("review.photo")}
      onError={() =>
        send({
          type: "FAILED",
          error: { code: "invalid-data", messageKey: "errors:files.notAPhoto", context: "[web/ReviewScreen]" },
        })
      }
      className="max-h-full max-w-full rounded-lg object-contain"
    />
  ) : null;
}

function useObjectUrl(blob: Blob): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const opened = URL.createObjectURL(blob);
    setUrl(opened);
    return () => URL.revokeObjectURL(opened);
  }, [blob]);
  return url;
}
