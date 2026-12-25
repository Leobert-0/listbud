import { MAX_RECEIPTS_PER_RECORD, type Receipt } from "@listbud/domain";
import { PhotoField } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { FormPhotosState } from "@/lib/useFormPhotos";
import { useCapture } from "@/providers/CaptureProvider";
import { CaptureLayer } from "@/screens/capture/CaptureLayer";
import { ReceiptLook } from "./ReceiptLook";
import { ReceiptThumb } from "./ReceiptThumb";

/** "Add a photo" of a form. The camera and the photo open on top of the form. */
export function FormPhotos({ label, state: { photos, add, remove } }: { label?: string; state: FormPhotosState }) {
  const { t } = useTranslation("receipts");
  const { send } = useCapture();
  const [isAdding, setIsAdding] = useState(false);
  const [opened, setOpened] = useState<Receipt | null>(null);
  return (
    <>
      <PhotoField
        label={label ?? t("form.label")}
        count={photos.length}
        max={MAX_RECEIPTS_PER_RECORD}
        onAdd={() => {
          send({ type: "START" });
          setIsAdding(true);
        }}
      >
        {photos.map((receipt, index) => (
          <ReceiptThumb
            key={receipt.id}
            receipt={receipt}
            number={index + 1}
            onOpen={() => setOpened(receipt)}
            onRemove={() => remove(receipt)}
          />
        ))}
      </PhotoField>
      {isAdding ? <CaptureLayer linkedTo={null} onSaved={add} onClose={() => setIsAdding(false)} /> : null}
      {opened ? <ReceiptLook receipt={opened} onClose={() => setOpened(null)} /> : null}
    </>
  );
}
