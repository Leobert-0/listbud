import { FileText, ImageOff, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";
import { Skeleton } from "../../primitives/skeleton";

type Props = {
  /** Its place in the row, from 1. */
  number: number;
  /** Undefined while loading, null when the photo is not on this device. */
  url: string | null | undefined;
  isPdf?: boolean;
  onOpen: () => void;
  /** Left out where the photo can only be looked at. */
  onRemove?: () => void;
};

/** A small photo in a form or on a record. A `<li>`. */
export function PhotoThumb({ number, url, isPdf = false, onOpen, onRemove }: Props) {
  const { t } = useTranslation("common");
  const Icon = isPdf ? FileText : ImageOff;
  return (
    <li className="grid justify-items-center">
      <button
        type="button"
        aria-label={t("form.openPhoto", { number })}
        onClick={onOpen}
        className="grid size-20 place-items-center overflow-hidden rounded-sm border border-hairline bg-surface text-mute"
      >
        {isPdf || url === null ? (
          <Icon aria-hidden className="size-6" />
        ) : url === undefined ? (
          <Skeleton shape="tile" className="size-full rounded-none" />
        ) : (
          // The top of a receipt is where the shop's name is.
          <img src={url} alt="" className="size-full object-cover object-top" />
        )}
      </button>
      {onRemove ? (
        <Button variant="icon" aria-label={t("form.removePhoto", { number })} onClick={onRemove}>
          <X aria-hidden />
        </Button>
      ) : null}
    </li>
  );
}
