import { Camera } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";

type Props = {
  label: string;
  /** Hides the label where a heading above says the same. */
  hideLabel?: boolean;
  /** How many photos there are, and MAX_RECEIPTS_PER_RECORD in the domain. */
  count: number;
  max: number;
  /** Left out for somebody who may only look. */
  onAdd?: () => void;
  /** PhotoThumbs. */
  children?: ReactNode;
};

export function PhotoField({ label, hideLabel = false, count, max, onAdd, children }: Props) {
  const { t } = useTranslation("common");
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? "sr-only" : "mb-2 text-caption font-medium text-ink"}>{label}</legend>
      {count > 0 ? <ul className="mb-3 flex flex-wrap gap-3">{children}</ul> : null}
      {!onAdd ? null : count < max ? (
        <Button variant="slate" size="sm" icon={<Camera aria-hidden className="size-5" />} onClick={onAdd}>
          {t("form.addPhoto")}
        </Button>
      ) : (
        <p className="text-caption text-mute">{t("form.photosFull", { count })}</p>
      )}
    </fieldset>
  );
}
