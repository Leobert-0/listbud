import { PHOTO_ZOOM, PhotoControl } from "@listbud/ui";
import { ZoomIn, ZoomOut } from "lucide-react";
import { useTranslation } from "react-i18next";

type Props = { zoom: number; onZoomChange: (zoom: number) => void };

/** Does what a double tap does, for somebody who does not know the double tap. */
export function ZoomControl({ zoom, onZoomChange }: Props) {
  const { t } = useTranslation("receipts");
  const isZoomed = zoom > 1;
  return (
    <PhotoControl
      icon={isZoomed ? ZoomOut : ZoomIn}
      label={isZoomed ? t("review.zoomOut") : t("review.zoomIn")}
      onPress={() => onZoomChange(isZoomed ? 1 : PHOTO_ZOOM)}
    />
  );
}
