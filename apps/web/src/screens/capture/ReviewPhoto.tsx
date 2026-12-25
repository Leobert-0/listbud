import { type PhotoProblem, photoProblem, type RotateDeg } from "@listbud/receipts";
import { Button, PHOTO_ZOOM, PhotoControl, PhotoViewer } from "@listbud/ui";
import { FileText, Image, RotateCcw, RotateCw, TriangleAlert, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { type CaptureDraft, useCapture } from "@/providers/CaptureProvider";

const nextTurn = { 0: 90, 90: 180, 180: 270, 270: 0 } as const;

type Props = {
  draft: CaptureDraft;
  onClose: () => void;
  /** The person likes the photo. What it is for comes after this. */
  onUse: (rotateDeg: RotateDeg) => void;
};

/** The photo before it is saved, with what can still be done to it. */
export function ReviewPhoto({ draft, onClose, onUse }: Props) {
  const { t } = useTranslation(["receipts", "errors"]);
  const { send, state, source, error } = useCapture();
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const [zoom, setZoom] = useState(1);
  const url = useObjectUrl(draft.blob);
  const problem = useProblem(draft.blob);
  const isPdf = draft.blob.type === "application/pdf";
  const isBusy = state === "saving" || state === "picking";
  const isZoomed = zoom > 1;
  const hint = error ? t(error.messageKey) : problem;

  return (
    <PhotoShell
      title={t("review.title")}
      onClose={onClose}
      photo={
        isPdf ? (
          <p className="grid justify-items-center gap-3 text-body text-on-dark">
            <FileText aria-hidden className="size-12" />
            {t("review.pdf", { size: Math.ceil(draft.blob.size / 1024) })}
          </p>
        ) : url ? (
          <PhotoViewer
            src={url}
            alt={t("review.photo")}
            rotateDeg={rotateDeg}
            zoom={zoom}
            onZoomChange={setZoom}
            onError={() =>
              send({
                type: "FAILED",
                error: { code: "invalid-data", messageKey: "errors:files.notAPhoto", context: "[web/ReviewPhoto]" },
              })
            }
          />
        ) : null
      }
      controls={
        <>
          {isPdf ? null : (
            <>
              <PhotoControl
                icon={isZoomed ? ZoomOut : ZoomIn}
                label={isZoomed ? t("review.zoomOut") : t("review.zoomIn")}
                onPress={() => setZoom(isZoomed ? 1 : PHOTO_ZOOM)}
              />
              <PhotoControl
                icon={RotateCw}
                label={t("review.rotate")}
                disabled={isBusy}
                onPress={() => setRotateDeg(nextTurn[rotateDeg])}
              />
            </>
          )}
          <PhotoControl
            icon={source === "camera" ? RotateCcw : Image}
            label={source === "camera" ? t("review.retake") : t("review.another")}
            disabled={state === "saving"}
            onPress={() => send({ type: "RETAKE" })}
          />
        </>
      }
      footer={
        <>
          <div role="alert" className="empty:absolute">
            {hint ? (
              <p className="mb-3 flex items-center gap-2 text-body text-on-dark">
                <TriangleAlert aria-hidden className="size-5 shrink-0" />
                {hint}
              </p>
            ) : null}
          </div>
          <Button variant="primary-on-dark" loading={state === "saving"} onClick={() => onUse(rotateDeg)}>
            {isPdf ? t("review.usePdf") : t("review.use")}
          </Button>
        </>
      }
    />
  );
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

/** A poor photo of a receipt is better than none, so this only says so. */
function useProblem(blob: Blob): string | null {
  const { t } = useTranslation("receipts");
  const [problem, setProblem] = useState<PhotoProblem | null>(null);
  useEffect(() => {
    let isShown = true;
    void photoProblem(blob).then((found) => isShown && setProblem(found));
    return () => {
      isShown = false;
    };
  }, [blob]);
  return problem && t(`review.problem.${problem}`);
}
