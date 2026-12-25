import { Button, cn } from "@listbud/ui";
import { ArrowLeft } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useFieldAboveKeyboard } from "@/lib/useFieldAboveKeyboard";
import { useGoBack } from "@/lib/useGoBack";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";

type Props = {
  title: string;
  /** One, such as a menu. */
  action?: ReactNode;
  /** An ActionBand. */
  footer?: ReactNode;
  children: ReactNode;
};

/** Detail, form and settings screens. No tab bar and no Add button. */
export function StackShell({ title, action, footer, children }: Props) {
  const { t } = useTranslation("common");
  const goBack = useGoBack();
  const keyboardOpen = useKeyboardOpen();
  const titleBar = useRef<HTMLElement>(null);
  useFieldAboveKeyboard(titleBar);
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header ref={titleBar} className="sticky top-0 z-sticky border-hairline border-b bg-surface pt-[var(--safe-top)]">
        <div className="mx-auto flex min-h-14 max-w-phone items-center gap-2 px-2">
          <Button variant="icon" aria-label={t("action.back")} onClick={() => goBack()}>
            <ArrowLeft aria-hidden />
          </Button>
          <h1 className="min-w-0 flex-1 text-body-strong">{title}</h1>
          {action}
        </div>
      </header>
      <main
        className={cn(
          "mx-auto grid w-full max-w-phone flex-1 content-start gap-8 px-4 pb-[calc(var(--safe-bottom)+32px)]",
          // The first choices of a form must fit above the keyboard of a small phone.
          keyboardOpen ? "pt-3" : "pt-6",
        )}
      >
        {children}
      </main>
      {footer}
    </div>
  );
}
