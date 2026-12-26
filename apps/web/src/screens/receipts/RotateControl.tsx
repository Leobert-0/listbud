import type { RotateDeg } from "@listbud/receipts";
import { PhotoControl } from "@listbud/ui";
import { RotateCw } from "lucide-react";
import { useTranslation } from "react-i18next";

const nextTurn = { 0: 90, 90: 180, 180: 270, 270: 0 } as const;

type Props = { rotateDeg: RotateDeg; onRotate: (rotateDeg: RotateDeg) => void };

/** Only the view turns. The photo stays as it was saved. */
export function RotateControl({ rotateDeg, onRotate }: Props) {
  const { t } = useTranslation("receipts");
  return <PhotoControl icon={RotateCw} label={t("viewer.rotate")} onPress={() => onRotate(nextTurn[rotateDeg])} />;
}
