import { Camera, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";

type Photo = { id: string; url: string };

type Props = {
  label: string;
  photos: readonly Photo[];
  /** MAX_RECEIPTS_PER_RECORD in the domain. */
  max: number;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
};

export function PhotoField({ label, photos, max, onAdd, onOpen, onRemove }: Props) {
  const { t } = useTranslation("common");
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-caption font-medium text-ink">{label}</legend>
      {photos.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-3">
          {photos.map((photo, index) => (
            <li key={photo.id} className="grid justify-items-center">
              <button
                type="button"
                aria-label={t("form.openPhoto", { number: index + 1 })}
                onClick={() => onOpen(photo.id)}
                className="rounded-sm"
              >
                {/* The top of a receipt is where the shop's name is. */}
                <img src={photo.url} alt="" className="size-20 rounded-sm object-cover object-top" />
              </button>
              <Button
                variant="icon"
                aria-label={t("form.removePhoto", { number: index + 1 })}
                onClick={() => onRemove(photo.id)}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {photos.length < max ? (
        <Button variant="slate" size="sm" icon={<Camera aria-hidden className="size-5" />} onClick={onAdd}>
          {t("form.addPhoto")}
        </Button>
      ) : (
        <p className="text-caption text-mute">{t("form.photosFull", { count: photos.length })}</p>
      )}
    </fieldset>
  );
}
