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
import { useNavigate } from "@tanstack/react-router";
import { Camera, Image } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { useGoBack } from "@/lib/useGoBack";
import { useIsWide } from "@/lib/useIsWide";
import { useCapture } from "@/providers/CaptureProvider";

const choices = [
  { source: "camera", name: "take", icon: Camera },
  { source: "gallery", name: "choose", icon: Image },
] as const;

/** M-12: a sheet on a phone, a dialog on a wide screen. */
export function CaptureScreen() {
  const { t } = useTranslation("receipts");
  const wide = useIsWide();
  const goBack = useGoBack();
  const navigate = useNavigate();
  const { send, state, receive, error } = useCapture();

  useEffect(() => {
    if (state === "reviewing") void navigate({ to: "/capture/review", replace: true });
    // What is left of the receipt before this one.
    else if (state === "saved" || state === "cancelled") send({ type: "START" });
  }, [state, send, navigate]);

  const onOpenChange = (open: boolean) => {
    if (open) return;
    send({ type: "CANCEL" });
    goBack();
  };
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

  return (
    <main className="min-h-dvh bg-canvas">
      {wide ? (
        <Dialog open onOpenChange={onOpenChange}>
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
        <Drawer open onOpenChange={onOpenChange}>
          <DrawerContent aria-describedby={undefined}>
            <DrawerTitle>{t("capture.title")}</DrawerTitle>
            <DrawerBody>{content}</DrawerBody>
          </DrawerContent>
        </Drawer>
      )}
    </main>
  );
}
