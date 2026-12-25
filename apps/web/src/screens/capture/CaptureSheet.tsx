import {
  Dialog,
  DialogContent,
  DialogTitle,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  FileDrop,
} from "@listbud/ui";
import { Camera, Image } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useIsWide } from "@/lib/useIsWide";
import { useCapture } from "@/providers/CaptureProvider";

const choices = [
  { source: "camera", name: "take", icon: Camera },
  { source: "gallery", name: "choose", icon: Image },
] as const;

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

/** Take or choose a photo: a sheet on a phone, a dialog on a wide screen. */
export function CaptureSheet({ open, onOpenChange }: Props) {
  const { t } = useTranslation("receipts");
  const wide = useIsWide();
  const { send, receive, error } = useCapture();
  const content = (
    <>
      <ul className="divide-y divide-hairline">
        {choices.map(({ source, name, icon: Icon }) => (
          <li key={source}>
            <button
              type="button"
              onClick={() => send({ type: "PICK", source })}
              className="flex min-h-16 w-full items-center gap-3 text-left text-body text-ink focus-visible:-outline-offset-2"
            >
              <Icon aria-hidden className="size-6 text-ink-muted" />
              {t(`capture.${name}`)}
            </button>
          </li>
        ))}
      </ul>
      <FormError error={error} />
    </>
  );
  return wide ? (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{t("capture.title")}</DialogTitle>
        {content}
        <FileDrop
          label={t("capture.drop")}
          action={t("capture.file")}
          accept="image/*,application/pdf"
          onFile={receive}
        />
      </DialogContent>
    </Dialog>
  ) : (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>{t("capture.title")}</DrawerTitle>
        <DrawerBody>{content}</DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
