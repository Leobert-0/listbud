import { Button } from "@listbud/ui";
import { ArrowLeft, X } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useGoBack } from "@/lib/useGoBack";
import { useDevice } from "@/providers/DeviceProvider";

type Props = {
  title: string;
  /** With this there is a cross in place of the arrow: a photo that is given up, not a screen to go back to. */
  onClose?: () => void;
  /** One, such as a menu. */
  action?: ReactNode;
  /** Takes all the space above the controls. Nothing covers it. */
  photo: ReactNode;
  /** One row of buttons with their names below them. */
  controls: ReactNode;
  /** The main button, in the brighter mint. */
  footer?: ReactNode;
};

/** Navy, so that a paper receipt is the brightest thing on the screen. */
export function PhotoShell({ title, onClose, action, photo, controls, footer }: Props) {
  const { t } = useTranslation("common");
  const { system } = useDevice();
  const goBack = useGoBack();

  useEffect(() => {
    system.setDarkSurface(true);
    return () => system.setDarkSurface(false);
  }, [system]);

  return (
    <div className="on-dark flex h-dvh flex-col bg-navy pt-[var(--safe-top)] pb-[calc(var(--safe-bottom)+16px)] text-on-dark">
      <header className="flex min-h-14 shrink-0 items-center gap-2 px-2">
        <Button
          variant="icon-on-dark"
          aria-label={onClose ? t("action.close") : t("action.back")}
          onClick={onClose ?? (() => goBack())}
        >
          {onClose ? <X aria-hidden /> : <ArrowLeft aria-hidden />}
        </Button>
        <h1 className="min-w-0 flex-1 text-body-strong text-on-dark">{title}</h1>
        {action}
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-4 px-4">
        {/* One row of a fixed height. Without it, a long receipt makes the row grow and runs off the screen. */}
        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 place-items-center">{photo}</div>
        <div className="mx-auto flex w-full max-w-phone shrink-0 justify-evenly">{controls}</div>
        {footer ? <div className="mx-auto grid w-full max-w-phone shrink-0">{footer}</div> : null}
      </main>
    </div>
  );
}
